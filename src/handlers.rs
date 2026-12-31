use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};

use axum::Json;
use axum::extract::{Multipart, Path, Query, State};
use axum::http::{HeaderMap, HeaderValue, StatusCode, header};
use axum::response::{IntoResponse, Redirect, Response};
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

use crate::auth::{
    AuthError, AuthState, SESSION_TTL_SECS, build_clear_cookie, build_session_cookie,
};
use crate::db::{ActivityEvent, Db, SignalEntry};
use crate::models::{ActivityConfig, PortfolioConfig, is_safe_url, validate_config};
use crate::spotify::{SpotifyPlayback, SpotifyService};
use crate::storage::{UploadError, UploadKind, delete_upload, save_upload};

pub struct AppState {
    pub db: Arc<Db>,
    pub uploads_dir: PathBuf,
    pub portfolio: RwLock<PortfolioConfig>,
    pub auth: RwLock<AuthState>,
    pub spotify: Arc<SpotifyService>,
    pub spotify_refresh_token_env: Option<String>,
    pub webhook_secret: String,
    pub oauth_state: RwLock<Option<String>>,
    pub signal_rate_limits: RwLock<HashMap<String, Vec<Instant>>>,
}

#[derive(Serialize)]
struct ErrorBody {
    error: String,
}

#[derive(Serialize)]
pub struct AuthStatusResponse {
    pub configured: bool,
    pub authenticated: bool,
    pub env_managed: bool,
    pub username: Option<String>,
    pub session_ttl_seconds: u64,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub username: String,
    pub password: String,
}

#[derive(Serialize)]
pub struct LoginResponse {
    pub authenticated: bool,
    pub configured: bool,
    pub expires_in_seconds: u64,
}

fn api_error(status: StatusCode, message: impl Into<String>) -> Response {
    (status, Json(ErrorBody { error: message.into() })).into_response()
}

pub async fn get_portfolio(State(state): State<Arc<AppState>>) -> Json<PortfolioConfig> {
    let cfg = state.portfolio.read().await.clone();
    Json(cfg)
}

pub async fn put_portfolio(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(payload): Json<PortfolioConfig>,
) -> Response {
    {
        let auth = state.auth.read().await;
        if !auth.is_authorized(&headers) {
            return api_error(StatusCode::UNAUTHORIZED, "Login required");
        }
    }

    if let Err(reason) = validate_config(&payload) {
        return api_error(StatusCode::BAD_REQUEST, reason);
    }

    if let Err(err) = state.db.save_portfolio(&payload) {
        return api_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Failed to save portfolio: {err}"),
        );
    }

    let mut current = state.portfolio.write().await;
    *current = payload.clone();

    (StatusCode::OK, Json(payload)).into_response()
}

pub async fn upload_file(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    mut multipart: Multipart,
) -> Response {
    {
        let auth = state.auth.read().await;
        if !auth.is_authorized(&headers) {
            return api_error(StatusCode::UNAUTHORIZED, "Login required");
        }
    }

    let mut kind: Option<UploadKind> = None;
    let mut file_name: Option<String> = None;
    let mut file_bytes: Option<Vec<u8>> = None;

    while let Ok(Some(field)) = multipart.next_field().await {
        match field.name() {
            Some("kind") => {
                if let Ok(text) = field.text().await {
                    kind = UploadKind::parse(&text);
                }
            }
            Some("file") => {
                file_name = field.file_name().map(|s| s.to_string());
                match field.bytes().await {
                    Ok(bytes) => file_bytes = Some(bytes.to_vec()),
                    Err(err) => {
                        return api_error(
                            StatusCode::BAD_REQUEST,
                            format!("Failed to read uploaded file: {err}"),
                        );
                    }
                }
            }
            _ => {}
        }
    }

    let Some(kind) = kind else {
        return api_error(
            StatusCode::BAD_REQUEST,
            "Invalid or missing 'kind' (expected avatar, thumbnail, video, or font)",
        );
    };
    let Some(original_name) = file_name else {
        return api_error(StatusCode::BAD_REQUEST, "Missing 'file' field");
    };
    let Some(bytes) = file_bytes else {
        return api_error(StatusCode::BAD_REQUEST, "Missing file bytes");
    };

    match save_upload(&state.uploads_dir, kind, &original_name, &bytes) {
        Ok(res) => (StatusCode::OK, Json(res)).into_response(),
        Err(UploadError::EmptyFile) => api_error(StatusCode::BAD_REQUEST, "Uploaded file is empty"),
        Err(UploadError::TooLarge(limit)) => api_error(
            StatusCode::PAYLOAD_TOO_LARGE,
            format!("File exceeds limit of {} MB", limit / (1024 * 1024)),
        ),
        Err(UploadError::UnsupportedExtension(ext)) => api_error(
            StatusCode::BAD_REQUEST,
            format!("Unsupported file extension '.{ext}'"),
        ),
        Err(UploadError::InvalidContent) => api_error(
            StatusCode::BAD_REQUEST,
            "File contents do not match its declared extension",
        ),
        Err(UploadError::InvalidFilename) => api_error(StatusCode::BAD_REQUEST, "Invalid filename"),
        Err(UploadError::NotFound) => api_error(StatusCode::NOT_FOUND, "File not found"),
        Err(UploadError::Io(msg)) => {
            api_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Storage error: {msg}"))
        }
    }
}

pub async fn delete_upload_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(filename): Path<String>,
) -> Response {
    {
        let auth = state.auth.read().await;
        if !auth.is_authorized(&headers) {
            return api_error(StatusCode::UNAUTHORIZED, "Login required");
        }
    }

    match delete_upload(&state.uploads_dir, &filename) {
        Ok(()) => StatusCode::NO_CONTENT.into_response(),
        Err(UploadError::InvalidFilename) => api_error(StatusCode::BAD_REQUEST, "Invalid filename"),
        Err(UploadError::NotFound) => api_error(StatusCode::NOT_FOUND, "Upload not found"),
        Err(UploadError::Io(msg)) => {
            api_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Delete error: {msg}"))
        }
        Err(_) => api_error(StatusCode::BAD_REQUEST, "Unable to delete file"),
    }
}

pub async fn get_auth_status(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Json<AuthStatusResponse> {
    let auth = state.auth.read().await;
    let authenticated = auth.is_authorized(&headers);
    Json(AuthStatusResponse {
        configured: auth.is_configured(),
        authenticated,
        env_managed: auth.is_env_managed(),
        username: if authenticated {
            auth.current_username()
        } else {
            None
        },
        session_ttl_seconds: SESSION_TTL_SECS,
    })
}

pub async fn post_auth_login(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<LoginRequest>,
) -> Response {
    let mut auth = state.auth.write().await;
    match auth.login(&payload.username, &payload.password) {
        Ok(token) => {
            let mut res = (
                StatusCode::OK,
                Json(LoginResponse {
                    authenticated: true,
                    configured: true,
                    expires_in_seconds: SESSION_TTL_SECS,
                }),
            )
                .into_response();
            if let Ok(cookie) = HeaderValue::from_str(&build_session_cookie(&token)) {
                res.headers_mut().insert(header::SET_COOKIE, cookie);
            }
            res
        }
        Err(AuthError::RateLimited) => api_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Too many failed attempts. Try again in a minute.",
        ),
        Err(AuthError::InvalidCredentials) => {
            api_error(StatusCode::UNAUTHORIZED, "Invalid username or password")
        }
        Err(AuthError::WeakInput(msg)) => api_error(StatusCode::BAD_REQUEST, msg),
        Err(AuthError::Io(msg)) => api_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Failed to save credentials: {msg}"),
        ),
        Err(_) => api_error(StatusCode::INTERNAL_SERVER_ERROR, "Login failed"),
    }
}

pub async fn post_auth_credentials(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(payload): Json<LoginRequest>,
) -> Response {
    let mut auth = state.auth.write().await;
    if !auth.is_authorized(&headers) {
        return api_error(StatusCode::UNAUTHORIZED, "Login required");
    }

    match auth.update_credentials(&payload.username, &payload.password) {
        Ok(()) => (
            StatusCode::OK,
            Json(AuthStatusResponse {
                configured: true,
                authenticated: true,
                env_managed: auth.is_env_managed(),
                username: auth.current_username(),
                session_ttl_seconds: SESSION_TTL_SECS,
            }),
        )
            .into_response(),
        Err(AuthError::EnvManaged) => api_error(
            StatusCode::CONFLICT,
            "Login credentials are managed by ADMIN_USERNAME / ADMIN_PASSWORD",
        ),
        Err(AuthError::WeakInput(msg)) => api_error(StatusCode::BAD_REQUEST, msg),
        Err(AuthError::Io(msg)) => api_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Failed to save credentials: {msg}"),
        ),
        Err(_) => api_error(StatusCode::BAD_REQUEST, "Could not update credentials"),
    }
}

pub async fn post_auth_logout(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Response {
    let auth = state.auth.read().await;
    auth.logout(&headers);
    let mut res = StatusCode::NO_CONTENT.into_response();
    if let Ok(cookie) = HeaderValue::from_str(&build_clear_cookie()) {
        res.headers_mut().insert(header::SET_COOKIE, cookie);
    }
    res
}

#[derive(Serialize)]
pub struct ActivityResponse {
    pub status: ActivityConfig,
    pub spotify: SpotifyPlayback,
    pub webhooks: Vec<ActivityEvent>,
}

#[derive(Deserialize)]
pub struct WebhookPayload {
    pub source: String,
    pub title: String,
    #[serde(default)]
    pub detail: String,
    #[serde(default)]
    pub url: Option<String>,
    #[serde(default)]
    pub status: Option<String>,
}

#[derive(Serialize)]
pub struct WebhookInfoResponse {
    pub endpoint: &'static str,
    pub secret: String,
    pub spotify_configured: bool,
    pub spotify_connected: bool,
}

#[derive(Deserialize)]
pub struct SpotifyCallbackQuery {
    pub code: Option<String>,
    pub state: Option<String>,
    pub error: Option<String>,
}

fn current_refresh_token(state: &AppState) -> Option<String> {
    state
        .db
        .get_setting("spotify_refresh_token")
        .filter(|s| !s.trim().is_empty())
        .or_else(|| {
            state
                .spotify_refresh_token_env
                .clone()
                .filter(|s| !s.trim().is_empty())
        })
}

fn constant_time_eq(a: &str, b: &str) -> bool {
    if a.len() != b.len() {
        return false;
    }
    a.bytes()
        .zip(b.bytes())
        .fold(0u8, |acc, (x, y)| acc | (x ^ y))
        == 0
}

fn extract_webhook_secret(headers: &HeaderMap) -> Option<String> {
    if let Some(val) = headers
        .get("x-webhook-secret")
        .and_then(|v| v.to_str().ok())
    {
        return Some(val.trim().to_string());
    }
    headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .map(|s| s.trim().to_string())
}

pub async fn get_activity(State(state): State<Arc<AppState>>) -> Json<ActivityResponse> {
    let status = state.portfolio.read().await.activity.clone();
    let rt = current_refresh_token(&state);
    let spotify = state.spotify.get_playback(rt.as_deref()).await;
    let webhooks = state.db.list_activity_events(5);
    Json(ActivityResponse {
        status,
        spotify,
        webhooks,
    })
}

pub async fn post_activity_webhook(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(payload): Json<WebhookPayload>,
) -> Response {
    let Some(provided) = extract_webhook_secret(&headers) else {
        return api_error(StatusCode::UNAUTHORIZED, "Missing webhook secret");
    };
    if !constant_time_eq(&provided, &state.webhook_secret) {
        return api_error(StatusCode::UNAUTHORIZED, "Invalid webhook secret");
    }

    let source = payload.source.trim();
    let title = payload.title.trim();
    let detail = payload.detail.trim();
    if source.is_empty() || source.len() > 32 {
        return api_error(StatusCode::BAD_REQUEST, "source must be 1..32 chars");
    }
    if title.is_empty() || title.len() > 120 {
        return api_error(StatusCode::BAD_REQUEST, "title must be 1..120 chars");
    }
    if detail.len() > 240 {
        return api_error(StatusCode::BAD_REQUEST, "detail max 240 chars");
    }

    let url = payload
        .url
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    if let Some(u) = url
        && !is_safe_url(u, false)
    {
        return api_error(StatusCode::BAD_REQUEST, "url must be http(s)://");
    }

    if let Some(new_status) = payload.status.as_deref().map(str::trim)
        && !new_status.is_empty()
    {
        if !matches!(new_status, "online" | "idle" | "busy" | "offline") {
            return api_error(
                StatusCode::BAD_REQUEST,
                "status must be online, idle, busy, or offline",
            );
        }
        let mut portfolio = state.portfolio.write().await;
        portfolio.activity.status = new_status.to_string();
        let _ = state.db.save_portfolio(&portfolio);
    }

    match state.db.push_activity_event(source, title, detail, url) {
        Ok(event) => (StatusCode::OK, Json(event)).into_response(),
        Err(err) => api_error(StatusCode::INTERNAL_SERVER_ERROR, err),
    }
}

pub async fn get_activity_webhook_info(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Response {
    {
        let auth = state.auth.read().await;
        if !auth.is_authorized(&headers) {
            return api_error(StatusCode::UNAUTHORIZED, "Login required");
        }
    }
    let connected = current_refresh_token(&state).is_some();
    (
        StatusCode::OK,
        Json(WebhookInfoResponse {
            endpoint: "/api/activity/webhook",
            secret: state.webhook_secret.clone(),
            spotify_configured: state.spotify.is_configured(),
            spotify_connected: connected,
        }),
    )
        .into_response()
}

pub async fn get_spotify_login(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Response {
    {
        let auth = state.auth.read().await;
        if !auth.is_authorized(&headers) {
            return api_error(StatusCode::UNAUTHORIZED, "Login required");
        }
    }
    let oauth_state = uuid::Uuid::new_v4().to_string();
    *state.oauth_state.write().await = Some(oauth_state.clone());
    match state.spotify.authorize_url(&oauth_state) {
        Ok(url) => Redirect::temporary(&url).into_response(),
        Err(err) => api_error(StatusCode::BAD_REQUEST, err),
    }
}

pub async fn get_spotify_callback(
    State(state): State<Arc<AppState>>,
    Query(query): Query<SpotifyCallbackQuery>,
) -> Response {
    if let Some(err) = query.error {
        return api_error(
            StatusCode::BAD_REQUEST,
            format!("Spotify authorization denied: {err}"),
        );
    }
    let expected = state.oauth_state.write().await.take();
    if expected.is_none() || query.state != expected {
        return api_error(StatusCode::BAD_REQUEST, "Invalid or expired OAuth state");
    }
    let Some(code) = query.code.filter(|c| !c.trim().is_empty()) else {
        return api_error(StatusCode::BAD_REQUEST, "Missing authorization code");
    };

    match state.spotify.exchange_code(&code).await {
        Ok(refresh_token) => {
            if let Err(err) = state.db.set_setting("spotify_refresh_token", &refresh_token) {
                return api_error(StatusCode::INTERNAL_SERVER_ERROR, err);
            }
            state.spotify.invalidate_cache().await;
            Redirect::temporary("/#view-activity").into_response()
        }
        Err(err) => api_error(StatusCode::BAD_GATEWAY, err),
    }
}

#[derive(Serialize)]
pub struct SignalsResponse {
    pub signals: Vec<SignalEntry>,
}

#[derive(Deserialize)]
pub struct CreateSignalRequest {
    pub handle: String,
    pub message: String,
    #[serde(default)]
    pub tag: Option<String>,
    #[serde(default)]
    pub website: Option<String>,
}

fn client_rate_key(headers: &HeaderMap) -> String {
    if let Some(forwarded) = headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split(',').next())
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        return forwarded.to_string();
    }
    if let Some(real_ip) = headers
        .get("x-real-ip")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        return real_ip.to_string();
    }
    "local".to_string()
}

pub async fn get_signals(State(state): State<Arc<AppState>>) -> Json<SignalsResponse> {
    let signals = state.db.list_signals(40);
    Json(SignalsResponse { signals })
}

pub async fn post_signal(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(payload): Json<CreateSignalRequest>,
) -> Response {
    if payload
        .website
        .as_deref()
        .is_some_and(|w| !w.trim().is_empty())
    {
        return api_error(StatusCode::BAD_REQUEST, "Rejected");
    }

    let clean_handle: String = payload
        .handle
        .trim()
        .trim_start_matches('@')
        .chars()
        .filter(|c| !c.is_control())
        .collect();
    if clean_handle.is_empty() || clean_handle.chars().count() > 28 {
        return api_error(StatusCode::BAD_REQUEST, "Handle must be 1..28 characters");
    }

    let clean_message: String = payload
        .message
        .replace(['\r', '\n'], " ")
        .trim()
        .chars()
        .filter(|c| !c.is_control())
        .collect();
    if clean_message.is_empty() || clean_message.chars().count() > 140 {
        return api_error(StatusCode::BAD_REQUEST, "Message must be 1..140 characters");
    }

    let tag = payload
        .tag
        .as_deref()
        .map(str::trim)
        .unwrap_or("ping")
        .to_ascii_lowercase();
    if !matches!(tag.as_str(), "ping" | "hi" | "ship" | "bug") {
        return api_error(StatusCode::BAD_REQUEST, "tag must be ping, hi, ship, or bug");
    }

    // Per-IP sliding window rate limit: max 3 signals per 60 seconds
    {
        let key = client_rate_key(&headers);
        let now = Instant::now();
        let window = Duration::from_secs(60);
        let mut limits = state.signal_rate_limits.write().await;
        limits.retain(|_, times| {
            times.retain(|t| now.duration_since(*t) < window);
            !times.is_empty()
        });
        let entry = limits.entry(key).or_default();
        if entry.len() >= 3 {
            return api_error(
                StatusCode::TOO_MANY_REQUESTS,
                "Rate limit exceeded — wait a minute before transmitting again",
            );
        }
        entry.push(now);
    }

    match state.db.insert_signal(&clean_handle, &clean_message, &tag) {
        Ok(entry) => (StatusCode::CREATED, Json(entry)).into_response(),
        Err(err) => api_error(StatusCode::INTERNAL_SERVER_ERROR, err),
    }
}

pub async fn delete_signal(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(id): Path<i64>,
) -> Response {
    {
        let auth = state.auth.read().await;
        if !auth.is_authorized(&headers) {
            return api_error(StatusCode::UNAUTHORIZED, "Login required");
        }
    }
    match state.db.delete_signal(id) {
        Ok(true) => (StatusCode::OK, Json(serde_json::json!({ "deleted": true }))).into_response(),
        Ok(false) => api_error(StatusCode::NOT_FOUND, "Signal not found"),
        Err(err) => api_error(StatusCode::INTERNAL_SERVER_ERROR, err),
    }
}
