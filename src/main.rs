mod auth;
mod db;
mod handlers;
mod models;
mod spotify;
mod storage;

use std::collections::HashMap;
use std::env;
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;

use axum::Router;
use axum::extract::DefaultBodyLimit;
use axum::http::{HeaderValue, header};
use axum::routing::{delete, get, post};
use tokio::sync::RwLock;
use tower_http::services::ServeDir;
use tower_http::set_header::SetResponseHeaderLayer;

use crate::auth::AuthState;
use crate::db::Db;
use crate::handlers::AppState;
use crate::spotify::{SpotifyConfig, SpotifyService};

const UPLOAD_BODY_LIMIT_BYTES: usize = 55 * 1024 * 1024;

pub fn build_router(state: Arc<AppState>, static_dir: PathBuf) -> Router {
    let upload_route = Router::new()
        .route("/api/upload", post(handlers::upload_file))
        .layer(DefaultBodyLimit::max(UPLOAD_BODY_LIMIT_BYTES));

    let uploads_serve = Router::new()
        .nest_service("/uploads", ServeDir::new(&state.uploads_dir))
        .layer(SetResponseHeaderLayer::overriding(
            header::X_CONTENT_TYPE_OPTIONS,
            HeaderValue::from_static("nosniff"),
        ));

    Router::new()
        .route(
            "/api/portfolio",
            get(handlers::get_portfolio).put(handlers::put_portfolio),
        )
        .merge(upload_route)
        .merge(uploads_serve)
        .route(
            "/api/uploads/{filename}",
            delete(handlers::delete_upload_handler),
        )
        .route("/api/auth/status", get(handlers::get_auth_status))
        .route("/api/auth/login", post(handlers::post_auth_login))
        .route("/api/auth/credentials", post(handlers::post_auth_credentials))
        .route("/api/auth/logout", post(handlers::post_auth_logout))
        .route("/api/activity", get(handlers::get_activity))
        .route("/api/activity/webhook", post(handlers::post_activity_webhook))
        .route(
            "/api/activity/webhook-info",
            get(handlers::get_activity_webhook_info),
        )
        .route("/api/spotify/login", get(handlers::get_spotify_login))
        .route("/api/spotify/callback", get(handlers::get_spotify_callback))
        .route(
            "/api/signals",
            get(handlers::get_signals).post(handlers::post_signal),
        )
        .route("/api/signals/{id}", delete(handlers::delete_signal))
        .fallback_service(ServeDir::new(static_dir))
        .with_state(state)
}

fn parse_dotenv(contents: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    for line in contents.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        let Some((key, raw_val)) = trimmed.split_once('=') else {
            continue;
        };
        let key = key.trim();
        let mut val = raw_val.trim();
        if (val.starts_with('"') && val.ends_with('"') && val.len() >= 2)
            || (val.starts_with('\'') && val.ends_with('\'') && val.len() >= 2)
        {
            val = &val[1..val.len() - 1];
        }
        if !key.is_empty() {
            map.insert(key.to_string(), val.to_string());
        }
    }
    map
}

fn env_or_dotenv(dotenv: &HashMap<String, String>, key: &str) -> Option<String> {
    env::var(key).ok().or_else(|| dotenv.get(key).cloned())
}

#[tokio::main]
async fn main() {
    let dotenv = std::fs::read_to_string(".env")
        .map(|raw| parse_dotenv(&raw))
        .unwrap_or_default();

    let data_dir = PathBuf::from(
        env_or_dotenv(&dotenv, "DATA_DIR").unwrap_or_else(|| "data".into()),
    );
    let db_path = data_dir.join("card.db");
    let legacy_portfolio_path = data_dir.join("portfolio.json");
    let legacy_auth_path = data_dir.join("auth.json");
    let uploads_dir = data_dir.join("uploads");
    let static_dir = PathBuf::from("static");

    if let Err(err) = std::fs::create_dir_all(&uploads_dir) {
        eprintln!("Failed to create uploads directory: {err}");
        std::process::exit(1);
    }

    let db = Arc::new(Db::open(&db_path).expect("Failed to open SQLite database"));
    let portfolio = db.load_or_init_portfolio(Some(&legacy_portfolio_path));
    let auth = AuthState::load(
        db.clone(),
        Some(&legacy_auth_path),
        env_or_dotenv(&dotenv, "ADMIN_USERNAME"),
        env_or_dotenv(&dotenv, "ADMIN_PASSWORD"),
    );

    let spotify_cfg = match (
        env_or_dotenv(&dotenv, "SPOTIFY_CLIENT_ID").filter(|s| !s.trim().is_empty()),
        env_or_dotenv(&dotenv, "SPOTIFY_CLIENT_SECRET").filter(|s| !s.trim().is_empty()),
    ) {
        (Some(client_id), Some(client_secret)) => Some(SpotifyConfig {
            client_id,
            client_secret,
            redirect_uri: env_or_dotenv(&dotenv, "SPOTIFY_REDIRECT_URI")
                .filter(|s| !s.trim().is_empty())
                .unwrap_or_else(|| "https://linx.vulnstack.xyz/api/spotify/callback".into()),
        }),
        _ => None,
    };
    let spotify_refresh_token_env = env_or_dotenv(&dotenv, "SPOTIFY_REFRESH_TOKEN");
    let webhook_secret = env_or_dotenv(&dotenv, "WEBHOOK_SECRET")
        .filter(|s| !s.trim().is_empty())
        .or_else(|| db.get_setting("webhook_secret"))
        .unwrap_or_else(|| {
            let generated = format!("whsec_{}", uuid::Uuid::new_v4().simple());
            let _ = db.set_setting("webhook_secret", &generated);
            generated
        });

    let state = Arc::new(AppState {
        db,
        uploads_dir,
        portfolio: RwLock::new(portfolio),
        auth: RwLock::new(auth),
        spotify: Arc::new(SpotifyService::new(spotify_cfg)),
        spotify_refresh_token_env,
        webhook_secret,
        oauth_state: RwLock::new(None),
        signal_rate_limits: RwLock::new(HashMap::new()),
    });

    let host = env_or_dotenv(&dotenv, "HOST").unwrap_or_else(|| "127.0.0.1".into());
    let port: u16 = env_or_dotenv(&dotenv, "PORT")
        .and_then(|p| p.parse().ok())
        .unwrap_or(3000);
    let addr: SocketAddr = format!("{host}:{port}")
        .parse()
        .expect("Invalid HOST or PORT");

    let app = build_router(state, static_dir);
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind TCP listener");

    println!("Card My Name listening on http://{addr}");
    axum::serve(listener, app).await.expect("Server error");
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::body::Body;
    use axum::http::{Request, StatusCode};
    use http_body_util::BodyExt;
    use tempfile::TempDir;
    use tower::ServiceExt;

    fn test_app() -> (Router, TempDir) {
        let dir = TempDir::new().unwrap();
        let db_path = dir.path().join("card.db");
        let uploads_dir = dir.path().join("uploads");
        let static_dir = dir.path().join("static");
        std::fs::create_dir_all(&uploads_dir).unwrap();
        std::fs::create_dir_all(&static_dir).unwrap();

        let db = Arc::new(Db::open(&db_path).unwrap());
        let portfolio = db.load_or_init_portfolio(None);
        let auth = AuthState::load(db.clone(), None, None, None);

        let state = Arc::new(AppState {
            db,
            uploads_dir,
            portfolio: RwLock::new(portfolio),
            auth: RwLock::new(auth),
            spotify: Arc::new(SpotifyService::new(None)),
            spotify_refresh_token_env: None,
            webhook_secret: "test_webhook_secret".into(),
            oauth_state: RwLock::new(None),
            signal_rate_limits: RwLock::new(HashMap::new()),
        });

        (build_router(state, static_dir), dir)
    }

    async fn login_cookie(app: &Router, username: &str, password: &str) -> String {
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/auth/login")
                    .header("content-type", "application/json")
                    .body(Body::from(
                        serde_json::json!({ "username": username, "password": password })
                            .to_string(),
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let set_cookie = res
            .headers()
            .get(header::SET_COOKIE)
            .unwrap()
            .to_str()
            .unwrap()
            .to_string();
        assert!(set_cookie.contains("Max-Age=900"));
        set_cookie.split(';').next().unwrap().to_string()
    }

    #[test]
    fn parses_dotenv_lines_and_quotes() {
        let parsed = parse_dotenv(
            "# comment\nADMIN_USERNAME=owner_raka\nADMIN_PASSWORD=\"K9!vX4#mQ7\"\nEMPTY=\n",
        );
        assert_eq!(parsed.get("ADMIN_USERNAME").map(String::as_str), Some("owner_raka"));
        assert_eq!(parsed.get("ADMIN_PASSWORD").map(String::as_str), Some("K9!vX4#mQ7"));
    }

    #[tokio::test]
    async fn portfolio_get_and_authenticated_put_persists() {
        let (app, _dir) = test_app();

        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/api/portfolio")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let body = res.into_body().collect().await.unwrap().to_bytes();
        let mut cfg: models::PortfolioConfig = serde_json::from_slice(&body).unwrap();

        let cookie = login_cookie(&app, "owner", "pass1234").await;
        cfg.profile.name = "Sinta Wijaya".into();

        let put_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("PUT")
                    .uri("/api/portfolio")
                    .header("content-type", "application/json")
                    .header(header::COOKIE, &cookie)
                    .body(Body::from(serde_json::to_vec(&cfg).unwrap()))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(put_res.status(), StatusCode::OK);

        let get_res = app
            .oneshot(
                Request::builder()
                    .uri("/api/portfolio")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        let updated: models::PortfolioConfig =
            serde_json::from_slice(&get_res.into_body().collect().await.unwrap().to_bytes())
                .unwrap();
        assert_eq!(updated.profile.name, "Sinta Wijaya");
    }

    #[tokio::test]
    async fn login_required_for_mutations_with_15min_token() {
        let (app, _dir) = test_app();

        // Unauthenticated PUT fails even before credentials are created
        let cfg = models::PortfolioConfig::default();
        let unauth_put = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("PUT")
                    .uri("/api/portfolio")
                    .header("content-type", "application/json")
                    .body(Body::from(serde_json::to_vec(&cfg).unwrap()))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(unauth_put.status(), StatusCode::UNAUTHORIZED);

        // First login creates credentials & issues 15-min token
        let cookie = login_cookie(&app, "raka", "kopi2026").await;

        // Wrong password fails
        let bad_login = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/auth/login")
                    .header("content-type", "application/json")
                    .body(Body::from(r#"{"username":"raka","password":"wrong"}"#))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(bad_login.status(), StatusCode::UNAUTHORIZED);

        // Authenticated PUT succeeds
        let auth_put = app
            .oneshot(
                Request::builder()
                    .method("PUT")
                    .uri("/api/portfolio")
                    .header("content-type", "application/json")
                    .header(header::COOKIE, cookie)
                    .body(Body::from(serde_json::to_vec(&cfg).unwrap()))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(auth_put.status(), StatusCode::OK);
    }

    #[tokio::test]
    async fn multipart_upload_and_serve_sets_nosniff() {
        let (app, _dir) = test_app();
        let cookie = login_cookie(&app, "owner", "pass1234").await;

        let boundary = "----cmnboundary123";
        let mut payload = Vec::new();
        payload.extend_from_slice(
            format!(
                "--{boundary}\r\nContent-Disposition: form-data; name=\"kind\"\r\n\r\navatar\r\n"
            )
            .as_bytes(),
        );
        payload.extend_from_slice(
            format!(
                "--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"pic.png\"\r\nContent-Type: image/png\r\n\r\n"
            )
            .as_bytes(),
        );
        payload.extend_from_slice(b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR");
        payload.extend_from_slice(format!("\r\n--{boundary}--\r\n").as_bytes());

        let up_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/upload")
                    .header(header::COOKIE, cookie)
                    .header(
                        "content-type",
                        format!("multipart/form-data; boundary={boundary}"),
                    )
                    .body(Body::from(payload))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(up_res.status(), StatusCode::OK);
        let body = up_res.into_body().collect().await.unwrap().to_bytes();
        let json: serde_json::Value = serde_json::from_slice(&body).unwrap();
        let url = json["url"].as_str().unwrap();

        let get_res = app
            .oneshot(Request::builder().uri(url).body(Body::empty()).unwrap())
            .await
            .unwrap();
        assert_eq!(get_res.status(), StatusCode::OK);
        assert_eq!(
            get_res.headers().get("x-content-type-options").unwrap(),
            "nosniff"
        );
    }

    #[tokio::test]
    async fn activity_webhook_requires_secret_and_persists_event() {
        let (app, _dir) = test_app();

        let unauth = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/activity/webhook")
                    .header("content-type", "application/json")
                    .body(Body::from(
                        serde_json::json!({
                            "source": "github",
                            "title": "Pushed commit"
                        })
                        .to_string(),
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(unauth.status(), StatusCode::UNAUTHORIZED);

        let valid = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/activity/webhook")
                    .header("content-type", "application/json")
                    .header("x-webhook-secret", "test_webhook_secret")
                    .body(Body::from(
                        serde_json::json!({
                            "source": "github",
                            "title": "Pushed 2 commits",
                            "detail": "card-my-name · main",
                            "status": "busy"
                        })
                        .to_string(),
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(valid.status(), StatusCode::OK);

        let act_res = app
            .oneshot(
                Request::builder()
                    .uri("/api/activity")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(act_res.status(), StatusCode::OK);
        let body = act_res.into_body().collect().await.unwrap().to_bytes();
        let json: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(json["status"]["status"], "busy");
        assert_eq!(json["webhooks"][0]["source"], "github");
        assert_eq!(json["webhooks"][0]["title"], "Pushed 2 commits");
    }

    #[tokio::test]
    async fn signals_post_list_and_auth_delete() {
        let (app, _dir) = test_app();

        // Public POST creates signal
        let created = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/signals")
                    .header("content-type", "application/json")
                    .body(Body::from(
                        serde_json::json!({
                            "handle": "@visitor",
                            "message": "Clean Rust build!",
                            "tag": "ship"
                        })
                        .to_string(),
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(created.status(), StatusCode::CREATED);
        let created_bytes = created.into_body().collect().await.unwrap().to_bytes();
        let created_json: serde_json::Value = serde_json::from_slice(&created_bytes).unwrap();
        let sig_id = created_json["id"].as_i64().unwrap();
        assert_eq!(created_json["handle"], "visitor");

        // Unauthenticated DELETE is rejected
        let unauth_del = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("DELETE")
                    .uri(format!("/api/signals/{sig_id}"))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(unauth_del.status(), StatusCode::UNAUTHORIZED);

        // Authenticated DELETE succeeds
        let cookie = login_cookie(&app, "owner", "secretpass").await;
        let auth_del = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("DELETE")
                    .uri(format!("/api/signals/{sig_id}"))
                    .header(header::COOKIE, cookie)
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(auth_del.status(), StatusCode::OK);
    }
}
