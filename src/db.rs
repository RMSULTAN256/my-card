use std::fs;
use std::path::Path;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

use rusqlite::{Connection, OptionalExtension, params};
use serde::Serialize;

use crate::models::PortfolioConfig;

const MAX_REVISIONS: i64 = 20;
const MAX_ACTIVITY_EVENTS: i64 = 10;
const MAX_SIGNALS: i64 = 60;

#[derive(Debug, Clone, Serialize)]
pub struct SignalEntry {
    pub id: i64,
    pub handle: String,
    pub message: String,
    pub tag: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct ActivityEvent {
    pub id: i64,
    pub source: String,
    pub title: String,
    pub detail: String,
    pub url: Option<String>,
    pub received_at: i64,
}

#[derive(Debug, Clone)]
pub struct StoredCredentials {
    pub username: String,
    pub salt: String,
    pub password_hash: String,
}

pub struct Db {
    conn: Mutex<Connection>,
}

impl Db {
    pub fn open(db_path: &Path) -> rusqlite::Result<Self> {
        if let Some(parent) = db_path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        let conn = Connection::open(db_path)?;
        conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS portfolio_state (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                config_json TEXT NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS portfolio_revisions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                config_json TEXT NOT NULL,
                saved_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS auth_credentials (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                username TEXT NOT NULL,
                salt TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                username TEXT NOT NULL,
                expires_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS kv_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS activity_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                source TEXT NOT NULL,
                title TEXT NOT NULL,
                detail TEXT NOT NULL,
                url TEXT,
                received_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS signals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                handle TEXT NOT NULL,
                message TEXT NOT NULL,
                tag TEXT NOT NULL DEFAULT 'ping',
                created_at INTEGER NOT NULL
            );
            ",
        )?;

        Ok(Self {
            conn: Mutex::new(conn),
        })
    }

    pub fn load_or_init_portfolio(&self, legacy_json_path: Option<&Path>) -> PortfolioConfig {
        let conn = self.conn.lock().expect("db mutex poisoned");
        let existing: Option<String> = conn
            .query_row(
                "SELECT config_json FROM portfolio_state WHERE id = 1",
                [],
                |row| row.get(0),
            )
            .optional()
            .ok()
            .flatten();

        if let Some(raw) = existing
            && let Ok(parsed) = serde_json::from_str::<PortfolioConfig>(&raw)
        {
            return parsed;
        }
        drop(conn);

        // Migrate existing legacy portfolio.json once if present
        let seed = legacy_json_path
            .and_then(|p| fs::read_to_string(p).ok())
            .and_then(|raw| serde_json::from_str::<PortfolioConfig>(&raw).ok())
            .unwrap_or_default();

        let _ = self.save_portfolio(&seed);
        seed
    }

    pub fn save_portfolio(&self, cfg: &PortfolioConfig) -> Result<(), String> {
        let json = serde_json::to_string(cfg).map_err(|e| e.to_string())?;
        let now = unix_now();
        let mut conn = self.conn.lock().expect("db mutex poisoned");
        let tx = conn.transaction().map_err(|e| e.to_string())?;

        tx.execute(
            "
            INSERT INTO portfolio_state (id, config_json, updated_at)
            VALUES (1, ?1, ?2)
            ON CONFLICT(id) DO UPDATE SET
                config_json = excluded.config_json,
                updated_at = excluded.updated_at
            ",
            params![json, now],
        )
        .map_err(|e| e.to_string())?;

        tx.execute(
            "INSERT INTO portfolio_revisions (config_json, saved_at) VALUES (?1, ?2)",
            params![json, now],
        )
        .map_err(|e| e.to_string())?;

        // Keep only the latest MAX_REVISIONS entries
        tx.execute(
            "
            DELETE FROM portfolio_revisions
            WHERE id NOT IN (
                SELECT id FROM portfolio_revisions ORDER BY id DESC LIMIT ?1
            )
            ",
            params![MAX_REVISIONS],
        )
        .map_err(|e| e.to_string())?;

        tx.commit().map_err(|e| e.to_string())
    }

    pub fn load_credentials(&self) -> Option<StoredCredentials> {
        let conn = self.conn.lock().expect("db mutex poisoned");
        conn.query_row(
            "SELECT username, salt, password_hash FROM auth_credentials WHERE id = 1",
            [],
            |row| {
                Ok(StoredCredentials {
                    username: row.get(0)?,
                    salt: row.get(1)?,
                    password_hash: row.get(2)?,
                })
            },
        )
        .optional()
        .ok()
        .flatten()
    }

    pub fn save_credentials(&self, creds: &StoredCredentials) -> Result<(), String> {
        let now = unix_now();
        let conn = self.conn.lock().expect("db mutex poisoned");
        conn.execute(
            "
            INSERT INTO auth_credentials (id, username, salt, password_hash, updated_at)
            VALUES (1, ?1, ?2, ?3, ?4)
            ON CONFLICT(id) DO UPDATE SET
                username = excluded.username,
                salt = excluded.salt,
                password_hash = excluded.password_hash,
                updated_at = excluded.updated_at
            ",
            params![creds.username, creds.salt, creds.password_hash, now],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn insert_session(&self, token: &str, username: &str, expires_at: i64) -> Result<(), String> {
        let now = unix_now();
        let conn = self.conn.lock().expect("db mutex poisoned");
        let _ = conn.execute("DELETE FROM sessions WHERE expires_at <= ?1", params![now]);
        conn.execute(
            "INSERT INTO sessions (token, username, expires_at) VALUES (?1, ?2, ?3)",
            params![token, username, expires_at],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn is_session_valid(&self, token: &str) -> bool {
        let now = unix_now();
        let conn = self.conn.lock().expect("db mutex poisoned");
        let _ = conn.execute("DELETE FROM sessions WHERE expires_at <= ?1", params![now]);
        conn.query_row(
            "SELECT expires_at FROM sessions WHERE token = ?1",
            params![token],
            |row| row.get::<_, i64>(0),
        )
        .optional()
        .ok()
        .flatten()
        .is_some_and(|exp| exp > now)
    }

    pub fn delete_session(&self, token: &str) {
        let conn = self.conn.lock().expect("db mutex poisoned");
        let _ = conn.execute("DELETE FROM sessions WHERE token = ?1", params![token]);
    }

    pub fn get_setting(&self, key: &str) -> Option<String> {
        let conn = self.conn.lock().expect("db mutex poisoned");
        conn.query_row(
            "SELECT value FROM kv_settings WHERE key = ?1",
            params![key],
            |row| row.get(0),
        )
        .optional()
        .ok()
        .flatten()
    }

    pub fn set_setting(&self, key: &str, value: &str) -> Result<(), String> {
        let now = unix_now();
        let conn = self.conn.lock().expect("db mutex poisoned");
        conn.execute(
            "
            INSERT INTO kv_settings (key, value, updated_at)
            VALUES (?1, ?2, ?3)
            ON CONFLICT(key) DO UPDATE SET
                value = excluded.value,
                updated_at = excluded.updated_at
            ",
            params![key, value, now],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn push_activity_event(
        &self,
        source: &str,
        title: &str,
        detail: &str,
        url: Option<&str>,
    ) -> Result<ActivityEvent, String> {
        let now = unix_now();
        let mut conn = self.conn.lock().expect("db mutex poisoned");
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        tx.execute(
            "INSERT INTO activity_events (source, title, detail, url, received_at) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![source, title, detail, url, now],
        )
        .map_err(|e| e.to_string())?;
        let id = tx.last_insert_rowid();
        tx.execute(
            "
            DELETE FROM activity_events
            WHERE id NOT IN (
                SELECT id FROM activity_events ORDER BY id DESC LIMIT ?1
            )
            ",
            params![MAX_ACTIVITY_EVENTS],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(ActivityEvent {
            id,
            source: source.to_string(),
            title: title.to_string(),
            detail: detail.to_string(),
            url: url.map(str::to_string),
            received_at: now,
        })
    }

    pub fn list_activity_events(&self, limit: usize) -> Vec<ActivityEvent> {
        let conn = self.conn.lock().expect("db mutex poisoned");
        let Ok(mut stmt) = conn.prepare(
            "SELECT id, source, title, detail, url, received_at FROM activity_events ORDER BY id DESC LIMIT ?1",
        ) else {
            return Vec::new();
        };
        let Ok(rows) = stmt.query_map(params![limit as i64], |row| {
            Ok(ActivityEvent {
                id: row.get(0)?,
                source: row.get(1)?,
                title: row.get(2)?,
                detail: row.get(3)?,
                url: row.get(4)?,
                received_at: row.get(5)?,
            })
        }) else {
            return Vec::new();
        };
        rows.filter_map(Result::ok).collect()
    }

    pub fn insert_signal(
        &self,
        handle: &str,
        message: &str,
        tag: &str,
    ) -> Result<SignalEntry, String> {
        let now = unix_now();
        let mut conn = self.conn.lock().expect("db mutex poisoned");
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        tx.execute(
            "INSERT INTO signals (handle, message, tag, created_at) VALUES (?1, ?2, ?3, ?4)",
            params![handle, message, tag, now],
        )
        .map_err(|e| e.to_string())?;
        let id = tx.last_insert_rowid();
        tx.execute(
            "
            DELETE FROM signals
            WHERE id NOT IN (
                SELECT id FROM signals ORDER BY id DESC LIMIT ?1
            )
            ",
            params![MAX_SIGNALS],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(SignalEntry {
            id,
            handle: handle.to_string(),
            message: message.to_string(),
            tag: tag.to_string(),
            created_at: now,
        })
    }

    pub fn list_signals(&self, limit: usize) -> Vec<SignalEntry> {
        let conn = self.conn.lock().expect("db mutex poisoned");
        let Ok(mut stmt) = conn.prepare(
            "SELECT id, handle, message, tag, created_at FROM signals ORDER BY id DESC LIMIT ?1",
        ) else {
            return Vec::new();
        };
        let Ok(rows) = stmt.query_map(params![limit as i64], |row| {
            Ok(SignalEntry {
                id: row.get(0)?,
                handle: row.get(1)?,
                message: row.get(2)?,
                tag: row.get(3)?,
                created_at: row.get(4)?,
            })
        }) else {
            return Vec::new();
        };
        rows.filter_map(Result::ok).collect()
    }

    pub fn delete_signal(&self, id: i64) -> Result<bool, String> {
        let conn = self.conn.lock().expect("db mutex poisoned");
        let changed = conn
            .execute("DELETE FROM signals WHERE id = ?1", params![id])
            .map_err(|e| e.to_string())?;
        Ok(changed > 0)
    }

    #[cfg(test)]
    pub fn revision_count(&self) -> i64 {
        let conn = self.conn.lock().expect("db mutex poisoned");
        conn.query_row("SELECT COUNT(*) FROM portfolio_revisions", [], |r| r.get(0))
            .unwrap_or(0)
    }
}

pub fn unix_now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    #[test]
    fn persists_portfolio_and_caps_revisions_at_20() {
        let dir = TempDir::new().unwrap();
        let db = Db::open(&dir.path().join("card.db")).unwrap();

        let mut cfg = db.load_or_init_portfolio(None);
        assert_eq!(db.revision_count(), 1);

        for i in 0..25 {
            cfg.profile.name = format!("Owner {i}");
            db.save_portfolio(&cfg).unwrap();
        }
        assert_eq!(db.revision_count(), MAX_REVISIONS);

        let reloaded = db.load_or_init_portfolio(None);
        assert_eq!(reloaded.profile.name, "Owner 24");
    }

    #[test]
    fn migrates_legacy_portfolio_json_on_first_open() {
        let dir = TempDir::new().unwrap();
        let legacy = dir.path().join("portfolio.json");
        let mut seed = PortfolioConfig::default();
        seed.profile.name = "Legacy User".into();
        fs::write(&legacy, serde_json::to_string(&seed).unwrap()).unwrap();

        let db = Db::open(&dir.path().join("card.db")).unwrap();
        let loaded = db.load_or_init_portfolio(Some(&legacy));
        assert_eq!(loaded.profile.name, "Legacy User");
    }
}
