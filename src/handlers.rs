use std::path::PathBuf;
use std::sync::Arc;

use axum::Json;
use axum::extract::{Multipart, Path, State};
use axum::http::{HeaderMap, HeaderValue, StatusCode, header};
use axum::response::{IntoResponse, Response};
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

use crate::auth::{
    AuthError, AuthState, SESSION_TTL_SECS, build_clear_cookie, build_session_cookie,
};
use crate::models::{PortfolioConfig, validate_config};
use crate::storage::{
    UploadError, UploadKind, delete_upload, save_portfolio_atomic, save_upload,
};

pub struct AppState {
    pub portfolio_path: PathBuf,
    pub uploads_dir: PathBuf,
    pub portfolio: RwLock<PortfolioConfig>,
    pub auth: RwLock<AuthState>,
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
        let mut auth = state.auth.write().await;
        if !auth.is_authorized(&headers) {
            return api_error(StatusCode::UNAUTHORIZED, "Login required");
        }
    }

    if let Err(reason) = validate_config(&payload) {
        return api_error(StatusCode::BAD_REQUEST, reason);
    }

    if let Err(err) = save_portfolio_atomic(&state.portfolio_path, &payload) {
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
        let mut auth = state.auth.write().await;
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
        let mut auth = state.auth.write().await;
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
    let mut auth = state.auth.write().await;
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
    let mut auth = state.auth.write().await;
    auth.logout(&headers);
    let mut res = StatusCode::NO_CONTENT.into_response();
    if let Ok(cookie) = HeaderValue::from_str(&build_clear_cookie()) {
        res.headers_mut().insert(header::SET_COOKIE, cookie);
    }
    res
}
