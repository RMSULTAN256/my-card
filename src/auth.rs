use std::fs;
use std::path::Path;
use std::sync::Arc;
use std::time::{Duration, Instant};

use axum::http::HeaderMap;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::db::{Db, StoredCredentials, unix_now};

const SESSION_COOKIE_NAME: &str = "cmn_session";
pub const SESSION_TTL_SECS: u64 = 15 * 60;
const RATE_LIMIT_WINDOW: Duration = Duration::from_secs(60);
const MAX_FAILED_ATTEMPTS: usize = 5;

#[derive(Deserialize)]
struct LegacyAuthFile {
    #[serde(default)]
    salt: String,
    #[serde(default)]
    username: Option<String>,
    #[serde(default)]
    password_hash: Option<String>,
}

#[derive(Debug)]
pub enum AuthError {
    RateLimited,
    InvalidCredentials,
    EnvManaged,
    WeakInput(String),
    Io(String),
}

pub struct AuthState {
    db: Arc<Db>,
    env_credentials: Option<(String, String)>,
    stored: Option<StoredCredentials>,
    failed_attempts: Vec<Instant>,
}

impl AuthState {
    pub fn load(
        db: Arc<Db>,
        legacy_auth_path: Option<&Path>,
        env_username: Option<String>,
        env_password: Option<String>,
    ) -> Self {
        let env_credentials = match (env_username, env_password) {
            (Some(u), Some(p)) if !u.trim().is_empty() && !p.trim().is_empty() => {
                Some((u.trim().to_string(), p.trim().to_string()))
            }
            _ => None,
        };

        let mut stored = db.load_credentials();
        if stored.is_none()
            && let Some(path) = legacy_auth_path
            && let Ok(raw) = fs::read_to_string(path)
            && let Ok(legacy) = serde_json::from_str::<LegacyAuthFile>(&raw)
            && let (Some(username), Some(password_hash)) = (legacy.username, legacy.password_hash)
            && !legacy.salt.is_empty()
        {
            let creds = StoredCredentials {
                username,
                salt: legacy.salt,
                password_hash,
            };
            let _ = db.save_credentials(&creds);
            stored = Some(creds);
        }

        Self {
            db,
            env_credentials,
            stored,
            failed_attempts: Vec::new(),
        }
    }

    pub fn is_configured(&self) -> bool {
        self.env_credentials.is_some() || self.stored.is_some()
    }

    pub fn is_env_managed(&self) -> bool {
        self.env_credentials.is_some()
    }

    pub fn current_username(&self) -> Option<String> {
        if let Some((u, _)) = &self.env_credentials {
            return Some(u.clone());
        }
        self.stored.as_ref().map(|c| c.username.clone())
    }

    pub fn is_authorized(&self, headers: &HeaderMap) -> bool {
        let Some(token) = extract_session_cookie(headers) else {
            return false;
        };
        self.db.is_session_valid(&token)
    }

    pub fn login(&mut self, username: &str, password: &str) -> Result<String, AuthError> {
        let now = Instant::now();
        self.failed_attempts
            .retain(|t| now.duration_since(*t) < RATE_LIMIT_WINDOW);

        if self.failed_attempts.len() >= MAX_FAILED_ATTEMPTS {
            return Err(AuthError::RateLimited);
        }

        // First-time setup: create initial owner username & password directly
        if !self.is_configured() {
            self.save_credentials(username, password)?;
            return self.issue_session(username.trim());
        }

        let trimmed_user = username.trim();
        let valid = if let Some((env_user, env_pass)) = &self.env_credentials {
            constant_time_eq(env_user.as_bytes(), trimmed_user.as_bytes())
                && constant_time_eq(env_pass.as_bytes(), password.as_bytes())
        } else if let Some(stored) = &self.stored {
            let candidate_hash = hash_secret(&stored.salt, trimmed_user, password);
            constant_time_eq(stored.username.as_bytes(), trimmed_user.as_bytes())
                && constant_time_eq(stored.password_hash.as_bytes(), candidate_hash.as_bytes())
        } else {
            false
        };

        if !valid {
            self.failed_attempts.push(now);
            return Err(AuthError::InvalidCredentials);
        }

        self.failed_attempts.clear();
        self.issue_session(trimmed_user)
    }

    pub fn update_credentials(&mut self, username: &str, password: &str) -> Result<(), AuthError> {
        if self.is_env_managed() {
            return Err(AuthError::EnvManaged);
        }
        self.save_credentials(username, password)
    }

    pub fn logout(&self, headers: &HeaderMap) {
        if let Some(token) = extract_session_cookie(headers) {
            self.db.delete_session(&token);
        }
    }

    fn issue_session(&self, username: &str) -> Result<String, AuthError> {
        let token = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
        let expires_at = unix_now() + SESSION_TTL_SECS as i64;
        self.db
            .insert_session(&token, username, expires_at)
            .map_err(AuthError::Io)?;
        Ok(token)
    }

    fn save_credentials(&mut self, username: &str, password: &str) -> Result<(), AuthError> {
        let user = username.trim();
        if user.len() < 3 || user.len() > 64 {
            return Err(AuthError::WeakInput(
                "Username must be between 3 and 64 characters".into(),
            ));
        }
        if password.len() < 4 || password.len() > 128 {
            return Err(AuthError::WeakInput(
                "Password must be between 4 and 128 characters".into(),
            ));
        }

        let salt = Uuid::new_v4().simple().to_string();
        let password_hash = hash_secret(&salt, user, password);
        let creds = StoredCredentials {
            username: user.to_string(),
            salt,
            password_hash,
        };

        self.db.save_credentials(&creds).map_err(AuthError::Io)?;
        self.stored = Some(creds);
        Ok(())
    }
}

pub fn hash_secret(salt: &str, username: &str, password: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(salt.as_bytes());
    hasher.update(b":");
    hasher.update(username.as_bytes());
    hasher.update(b":");
    hasher.update(password.as_bytes());
    let digest = hasher.finalize();
    let mut hex = String::with_capacity(64);
    for byte in digest {
        hex.push_str(&format!("{byte:02x}"));
    }
    hex
}

pub fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

pub fn extract_session_cookie(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(axum::http::header::COOKIE)?.to_str().ok()?;
    for part in raw.split(';') {
        let trimmed = part.trim();
        if let Some(value) = trimmed.strip_prefix(&format!("{SESSION_COOKIE_NAME}="))
            && !value.is_empty()
        {
            return Some(value.to_string());
        }
    }
    None
}

pub fn build_session_cookie(token: &str) -> String {
    format!(
        "{SESSION_COOKIE_NAME}={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age={SESSION_TTL_SECS}"
    )
}

pub fn build_clear_cookie() -> String {
    format!("{SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0")
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;
    use tempfile::TempDir;

    #[test]
    fn login_persists_credentials_and_15min_session_in_sqlite() {
        let dir = TempDir::new().unwrap();
        let db = Arc::new(Db::open(&dir.path().join("card.db")).unwrap());
        let mut state = AuthState::load(db.clone(), None, None, None);

        assert!(!state.is_configured());
        assert!(!state.is_authorized(&HeaderMap::new()));
        assert_eq!(SESSION_TTL_SECS, 900);

        let token = state.login("owner", "secret123").unwrap();
        assert!(state.is_configured());

        let mut headers = HeaderMap::new();
        headers.insert(
            axum::http::header::COOKIE,
            HeaderValue::from_str(&format!("cmn_session={token}")).unwrap(),
        );
        assert!(state.is_authorized(&headers));

        // Session survives reload from SQLite
        let reloaded = AuthState::load(db.clone(), None, None, None);
        assert!(reloaded.is_configured());
        assert_eq!(reloaded.current_username().as_deref(), Some("owner"));
        assert!(reloaded.is_authorized(&headers));

        // Wrong password rejected
        assert!(matches!(
            state.login("owner", "wrong"),
            Err(AuthError::InvalidCredentials)
        ));

        state.logout(&headers);
        assert!(!state.is_authorized(&headers));

        // Expired token in SQLite is rejected
        db.insert_session("expired", "owner", unix_now() - 10).unwrap();
        let mut exp_headers = HeaderMap::new();
        exp_headers.insert(
            axum::http::header::COOKIE,
            HeaderValue::from_static("cmn_session=expired"),
        );
        assert!(!state.is_authorized(&exp_headers));
    }

    #[test]
    fn rate_limits_after_five_failures() {
        let dir = TempDir::new().unwrap();
        let db = Arc::new(Db::open(&dir.path().join("card.db")).unwrap());
        let mut state = AuthState::load(
            db,
            None,
            Some("admin".into()),
            Some("pass1234".into()),
        );

        for _ in 0..5 {
            assert!(matches!(
                state.login("admin", "wrong"),
                Err(AuthError::InvalidCredentials)
            ));
        }
        assert!(matches!(
            state.login("admin", "pass1234"),
            Err(AuthError::RateLimited)
        ));
    }
}
