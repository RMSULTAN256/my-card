use std::fs;
use std::path::Path;

use serde::Serialize;
use uuid::Uuid;

use crate::models::PortfolioConfig;

pub const MAX_IMAGE_OR_FONT_BYTES: usize = 5 * 1024 * 1024;
pub const MAX_VIDEO_BYTES: usize = 50 * 1024 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum UploadKind {
    Avatar,
    Thumbnail,
    Video,
    Font,
}

impl UploadKind {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "avatar" => Some(Self::Avatar),
            "thumbnail" => Some(Self::Thumbnail),
            "video" => Some(Self::Video),
            "font" => Some(Self::Font),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Avatar => "avatar",
            Self::Thumbnail => "thumbnail",
            Self::Video => "video",
            Self::Font => "font",
        }
    }

    pub fn max_bytes(self) -> usize {
        match self {
            Self::Video => MAX_VIDEO_BYTES,
            Self::Avatar | Self::Thumbnail | Self::Font => MAX_IMAGE_OR_FONT_BYTES,
        }
    }
}

#[derive(Debug, Serialize)]
pub struct UploadResult {
    pub url: String,
    pub filename: String,
    pub kind: String,
    pub format: String,
}

#[derive(Debug)]
pub enum UploadError {
    EmptyFile,
    TooLarge(usize),
    UnsupportedExtension(String),
    InvalidContent,
    InvalidFilename,
    NotFound,
    Io(String),
}

pub fn load_portfolio(path: &Path) -> PortfolioConfig {
    if let Ok(raw) = fs::read_to_string(path)
        && let Ok(parsed) = serde_json::from_str::<PortfolioConfig>(&raw)
    {
        return parsed;
    }

    let seed = PortfolioConfig::default();
    let _ = save_portfolio_atomic(path, &seed);
    seed
}

pub fn save_portfolio_atomic(path: &Path, cfg: &PortfolioConfig) -> std::io::Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let json = serde_json::to_string_pretty(cfg)?;
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, json)?;
    fs::rename(&tmp, path)?;
    Ok(())
}

pub fn save_upload(
    uploads_dir: &Path,
    kind: UploadKind,
    original_filename: &str,
    bytes: &[u8],
) -> Result<UploadResult, UploadError> {
    if bytes.is_empty() {
        return Err(UploadError::EmptyFile);
    }
    let max_bytes = kind.max_bytes();
    if bytes.len() > max_bytes {
        return Err(UploadError::TooLarge(max_bytes));
    }

    let ext = Path::new(original_filename)
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase())
        .unwrap_or_default();

    if !is_allowed_ext(kind, &ext) {
        return Err(UploadError::UnsupportedExtension(ext));
    }
    if !matches_magic_bytes(&ext, bytes) {
        return Err(UploadError::InvalidContent);
    }

    fs::create_dir_all(uploads_dir).map_err(|e| UploadError::Io(e.to_string()))?;

    let filename = format!("{}_{}.{}", kind.as_str(), Uuid::new_v4().simple(), ext);
    let dest = uploads_dir.join(&filename);
    fs::write(&dest, bytes).map_err(|e| UploadError::Io(e.to_string()))?;

    Ok(UploadResult {
        url: format!("/uploads/{filename}"),
        filename,
        kind: kind.as_str().into(),
        format: font_format_for_ext(&ext),
    })
}

pub fn delete_upload(uploads_dir: &Path, filename: &str) -> Result<(), UploadError> {
    if !is_safe_filename(filename) {
        return Err(UploadError::InvalidFilename);
    }
    let target = uploads_dir.join(filename);
    if !target.exists() {
        return Err(UploadError::NotFound);
    }
    fs::remove_file(target).map_err(|e| UploadError::Io(e.to_string()))
}

pub fn is_safe_filename(name: &str) -> bool {
    if name.is_empty() || name.len() > 128 || name.contains("..") {
        return false;
    }
    let Some((stem, ext)) = name.split_once('.') else {
        return false;
    };
    !stem.is_empty()
        && !ext.is_empty()
        && !ext.contains('.')
        && stem
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-'))
        && ext.chars().all(|c| c.is_ascii_alphanumeric())
}

fn is_allowed_ext(kind: UploadKind, ext: &str) -> bool {
    match kind {
        UploadKind::Avatar | UploadKind::Thumbnail => {
            matches!(ext, "png" | "jpg" | "jpeg" | "webp" | "gif")
        }
        UploadKind::Video => matches!(ext, "mp4" | "webm"),
        UploadKind::Font => matches!(ext, "woff2" | "woff" | "ttf" | "otf"),
    }
}

fn font_format_for_ext(ext: &str) -> String {
    match ext {
        "woff2" => "woff2".into(),
        "woff" => "woff".into(),
        "ttf" => "truetype".into(),
        "otf" => "opentype".into(),
        other => other.into(),
    }
}

fn matches_magic_bytes(ext: &str, bytes: &[u8]) -> bool {
    match ext {
        "png" => bytes.starts_with(b"\x89PNG\r\n\x1a\n"),
        "jpg" | "jpeg" => bytes.starts_with(b"\xff\xd8\xff"),
        "webp" => bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP",
        "gif" => bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a"),
        "mp4" => bytes.len() >= 12 && &bytes[4..8] == b"ftyp",
        "webm" => bytes.starts_with(&[0x1A, 0x45, 0xDF, 0xA3]),
        "woff2" => bytes.starts_with(b"wOF2"),
        "woff" => bytes.starts_with(b"wOFF"),
        "ttf" => bytes.starts_with(&[0x00, 0x01, 0x00, 0x00]) || bytes.starts_with(b"true"),
        "otf" => bytes.starts_with(b"OTTO"),
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    #[test]
    fn saves_valid_uploads_and_rejects_spoofed_or_unsafe_files() {
        let dir = TempDir::new().unwrap();

        let png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR";
        let res = save_upload(dir.path(), UploadKind::Avatar, "me.png", png).unwrap();
        assert!(res.url.starts_with("/uploads/avatar_"));
        assert!(dir.path().join(&res.filename).exists());

        let mp4 = b"\x00\x00\x00\x18ftypisom\x00\x00\x02\x00";
        let vres = save_upload(dir.path(), UploadKind::Video, "bg.mp4", mp4).unwrap();
        assert!(vres.url.starts_with("/uploads/video_"));

        let woff2 = b"wOF2\x00\x01\x00\x00test";
        let fres = save_upload(dir.path(), UploadKind::Font, "MyFont.woff2", woff2).unwrap();
        assert_eq!(fres.format, "woff2");

        // Reject SVG (stored XSS vector)
        assert!(matches!(
            save_upload(dir.path(), UploadKind::Avatar, "x.svg", b"<svg></svg>"),
            Err(UploadError::UnsupportedExtension(_))
        ));

        // Reject spoofed magic bytes
        assert!(matches!(
            save_upload(dir.path(), UploadKind::Avatar, "fake.png", b"not a png"),
            Err(UploadError::InvalidContent)
        ));

        // Reject path traversal on delete
        assert!(matches!(
            delete_upload(dir.path(), "../secret.png"),
            Err(UploadError::InvalidFilename)
        ));

        // Valid delete works
        delete_upload(dir.path(), &res.filename).unwrap();
        assert!(!dir.path().join(&res.filename).exists());
    }
}
