use std::time::{Duration, Instant};

use reqwest::Client;
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

const SPOTIFY_AUTHORIZE_URL: &str = "https://accounts.spotify.com/authorize";
const SPOTIFY_TOKEN_URL: &str = "https://accounts.spotify.com/api/token";
const SPOTIFY_CURRENTLY_PLAYING_URL: &str = "https://api.spotify.com/v1/me/player/currently-playing";
const SPOTIFY_RECENTLY_PLAYED_URL: &str = "https://api.spotify.com/v1/me/player/recently-played?limit=1";
const PLAYBACK_CACHE_TTL: Duration = Duration::from_secs(15);

#[derive(Debug, Clone)]
pub struct SpotifyConfig {
    pub client_id: String,
    pub client_secret: String,
    pub redirect_uri: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct SpotifyTrack {
    pub title: String,
    pub artists: String,
    pub album: String,
    pub cover_url: Option<String>,
    pub track_url: Option<String>,
    pub progress_ms: Option<u64>,
    pub duration_ms: Option<u64>,
    pub played_at: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct SpotifyPlayback {
    pub configured: bool,
    pub connected: bool,
    pub is_playing: bool,
    pub track: Option<SpotifyTrack>,
}

#[derive(Debug, Clone)]
struct CachedToken {
    access_token: String,
    expires_at: Instant,
}

#[derive(Debug, Clone)]
struct CachedPlayback {
    data: SpotifyPlayback,
    fetched_at: Instant,
}

pub struct SpotifyService {
    client: Client,
    config: Option<SpotifyConfig>,
    token_cache: RwLock<Option<CachedToken>>,
    playback_cache: RwLock<Option<CachedPlayback>>,
}

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
    expires_in: u64,
    refresh_token: Option<String>,
}

#[derive(Deserialize)]
struct CurrentlyPlayingResponse {
    is_playing: Option<bool>,
    progress_ms: Option<u64>,
    item: Option<ApiTrack>,
}

#[derive(Deserialize)]
struct RecentlyPlayedResponse {
    items: Vec<RecentlyPlayedItem>,
}

#[derive(Deserialize)]
struct RecentlyPlayedItem {
    track: ApiTrack,
    played_at: Option<String>,
}

#[derive(Deserialize)]
struct ApiTrack {
    name: String,
    duration_ms: Option<u64>,
    artists: Vec<ApiArtist>,
    album: ApiAlbum,
    external_urls: Option<ApiExternalUrls>,
}

#[derive(Deserialize)]
struct ApiArtist {
    name: String,
}

#[derive(Deserialize)]
struct ApiAlbum {
    name: String,
    images: Vec<ApiImage>,
}

#[derive(Deserialize)]
struct ApiImage {
    url: String,
}

#[derive(Deserialize)]
struct ApiExternalUrls {
    spotify: Option<String>,
}

impl SpotifyService {
    pub fn new(config: Option<SpotifyConfig>) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(6))
            .build()
            .unwrap_or_else(|_| Client::new());
        Self {
            client,
            config,
            token_cache: RwLock::new(None),
            playback_cache: RwLock::new(None),
        }
    }

    pub fn is_configured(&self) -> bool {
        self.config.is_some()
    }

    pub fn authorize_url(&self, state: &str) -> Result<String, String> {
        let cfg = self
            .config
            .as_ref()
            .ok_or_else(|| "Spotify client credentials not configured".to_string())?;
        let url = reqwest::Url::parse_with_params(
            SPOTIFY_AUTHORIZE_URL,
            &[
                ("response_type", "code"),
                ("client_id", cfg.client_id.as_str()),
                (
                    "scope",
                    "user-read-currently-playing user-read-recently-played",
                ),
                ("redirect_uri", cfg.redirect_uri.as_str()),
                ("state", state),
            ],
        )
        .map_err(|e| e.to_string())?;
        Ok(url.to_string())
    }

    pub async fn exchange_code(&self, code: &str) -> Result<String, String> {
        let cfg = self
            .config
            .as_ref()
            .ok_or_else(|| "Spotify client credentials not configured".to_string())?;
        let res = self
            .client
            .post(SPOTIFY_TOKEN_URL)
            .basic_auth(&cfg.client_id, Some(&cfg.client_secret))
            .form(&[
                ("grant_type", "authorization_code"),
                ("code", code),
                ("redirect_uri", cfg.redirect_uri.as_str()),
            ])
            .send()
            .await
            .map_err(|e| format!("Spotify token request failed: {e}"))?;

        if !res.status().is_success() {
            let status = res.status();
            let body = res.text().await.unwrap_or_default();
            return Err(format!("Spotify token exchange failed ({status}): {body}"));
        }

        let token: TokenResponse = res
            .json()
            .await
            .map_err(|e| format!("Invalid Spotify token response: {e}"))?;
        let refresh_token = token
            .refresh_token
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| "Spotify did not return a refresh_token".to_string())?;

        *self.token_cache.write().await = Some(CachedToken {
            access_token: token.access_token,
            expires_at: Instant::now() + Duration::from_secs(token.expires_in.saturating_sub(60)),
        });
        *self.playback_cache.write().await = None;
        Ok(refresh_token)
    }

    pub async fn invalidate_cache(&self) {
        *self.playback_cache.write().await = None;
    }

    async fn get_access_token(&self, refresh_token: &str) -> Result<String, String> {
        if let Some(cached) = self.token_cache.read().await.as_ref()
            && Instant::now() < cached.expires_at
        {
            return Ok(cached.access_token.clone());
        }

        let cfg = self
            .config
            .as_ref()
            .ok_or_else(|| "Spotify client credentials not configured".to_string())?;
        let res = self
            .client
            .post(SPOTIFY_TOKEN_URL)
            .basic_auth(&cfg.client_id, Some(&cfg.client_secret))
            .form(&[
                ("grant_type", "refresh_token"),
                ("refresh_token", refresh_token),
            ])
            .send()
            .await
            .map_err(|e| format!("Spotify refresh failed: {e}"))?;

        if !res.status().is_success() {
            let status = res.status();
            return Err(format!("Spotify refresh error ({status})"));
        }

        let token: TokenResponse = res
            .json()
            .await
            .map_err(|e| format!("Invalid Spotify refresh JSON: {e}"))?;
        let access_token = token.access_token.clone();
        *self.token_cache.write().await = Some(CachedToken {
            access_token: token.access_token,
            expires_at: Instant::now() + Duration::from_secs(token.expires_in.saturating_sub(60)),
        });
        Ok(access_token)
    }

    pub async fn get_playback(&self, refresh_token: Option<&str>) -> SpotifyPlayback {
        let Some(_) = &self.config else {
            return SpotifyPlayback {
                configured: false,
                connected: false,
                is_playing: false,
                track: None,
            };
        };
        let Some(rt) = refresh_token.map(str::trim).filter(|s| !s.is_empty()) else {
            return SpotifyPlayback {
                configured: true,
                connected: false,
                is_playing: false,
                track: None,
            };
        };

        if let Some(cached) = self.playback_cache.read().await.as_ref()
            && cached.fetched_at.elapsed() < PLAYBACK_CACHE_TTL
        {
            return cached.data.clone();
        }

        let result = self.fetch_playback_uncached(rt).await;
        *self.playback_cache.write().await = Some(CachedPlayback {
            data: result.clone(),
            fetched_at: Instant::now(),
        });
        result
    }

    async fn fetch_playback_uncached(&self, refresh_token: &str) -> SpotifyPlayback {
        let Ok(access_token) = self.get_access_token(refresh_token).await else {
            return SpotifyPlayback {
                configured: true,
                connected: false,
                is_playing: false,
                track: None,
            };
        };

        if let Ok(res) = self
            .client
            .get(SPOTIFY_CURRENTLY_PLAYING_URL)
            .bearer_auth(&access_token)
            .send()
            .await
            && res.status().is_success()
            && res.status() != reqwest::StatusCode::NO_CONTENT
            && let Ok(cur) = res.json::<CurrentlyPlayingResponse>().await
            && let Some(item) = cur.item
        {
            return SpotifyPlayback {
                configured: true,
                connected: true,
                is_playing: cur.is_playing.unwrap_or(false),
                track: Some(map_api_track(item, cur.progress_ms, None)),
            };
        }

        if let Ok(res) = self
            .client
            .get(SPOTIFY_RECENTLY_PLAYED_URL)
            .bearer_auth(&access_token)
            .send()
            .await
            && res.status().is_success()
            && let Ok(recent) = res.json::<RecentlyPlayedResponse>().await
            && let Some(first) = recent.items.into_iter().next()
        {
            return SpotifyPlayback {
                configured: true,
                connected: true,
                is_playing: false,
                track: Some(map_api_track(first.track, None, first.played_at)),
            };
        }

        SpotifyPlayback {
            configured: true,
            connected: true,
            is_playing: false,
            track: None,
        }
    }
}

fn map_api_track(
    item: ApiTrack,
    progress_ms: Option<u64>,
    played_at: Option<String>,
) -> SpotifyTrack {
    let artists = item
        .artists
        .into_iter()
        .map(|a| a.name)
        .collect::<Vec<_>>()
        .join(", ");
    let cover_url = item.album.images.into_iter().next().map(|img| img.url);
    let track_url = item.external_urls.and_then(|u| u.spotify);
    SpotifyTrack {
        title: item.name,
        artists,
        album: item.album.name,
        cover_url,
        track_url,
        progress_ms,
        duration_ms: item.duration_ms,
        played_at,
    }
}
