use serde::{Deserialize, Serialize};

pub const MAX_LINKS: usize = 30;
pub const MAX_PROJECTS: usize = 40;
pub const MAX_STACKS: usize = 40;
pub const MAX_SUBDOMAINS: usize = 20;
pub const MAX_CUSTOM_FONTS: usize = 15;
pub const MAX_TAGS_PER_PROJECT: usize = 8;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PortfolioConfig {
    pub profile: Profile,
    pub links: Vec<SocialLink>,
    #[serde(default = "default_stacks")]
    pub stacks: Vec<StackItem>,
    pub projects: Vec<ProjectItem>,
    #[serde(default)]
    pub sites: SitesConfig,
    pub theme: ThemeConfig,
    #[serde(default)]
    pub activity: ActivityConfig,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
pub struct SitesConfig {
    #[serde(default)]
    pub main_domain: String,
    #[serde(default)]
    pub main_url: Option<String>,
    #[serde(default)]
    pub subdomains: Vec<SubdomainItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SubdomainItem {
    pub id: String,
    pub host: String,
    #[serde(default)]
    pub label: String,
    pub url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActivityConfig {
    pub status: String,
    pub headline: String,
    pub idle_text: String,
}

impl Default for ActivityConfig {
    fn default() -> Self {
        Self {
            status: "online".into(),
            headline: "Building & shipping".into(),
            idle_text: "Away from keyboard — probably reading or AFK.".into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct StackItem {
    pub id: String,
    pub name: String,
    pub category: String,
    #[serde(default)]
    pub icon: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Profile {
    pub name: String,
    pub tagline: String,
    pub bio: String,
    pub location: String,
    pub avatar_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SocialLink {
    pub id: String,
    pub platform: String,
    pub label: String,
    pub url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ProjectItem {
    pub id: String,
    pub title: String,
    pub year: String,
    pub description: String,
    pub tags: Vec<String>,
    pub live_url: Option<String>,
    pub repo_url: Option<String>,
    pub thumbnail_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ThemeConfig {
    #[serde(default = "default_card_style")]
    pub card_style: String,
    pub background_mode: String,
    pub background_video_url: Option<String>,
    pub background_color: String,
    pub background_overlay: f32,
    pub video_muted: bool,
    pub card_bg: String,
    pub card_opacity: f32,
    pub card_blur: u8,
    pub card_radius: u8,
    pub text_color: String,
    pub accent_color: String,
    pub display_font: String,
    pub body_font: String,
    pub font_scale: String,
    pub custom_fonts: Vec<CustomFont>,
}

fn default_card_style() -> String {
    "minimal".into()
}

fn default_stacks() -> Vec<StackItem> {
    vec![
        StackItem {
            id: "stack-ts".into(),
            name: "TypeScript".into(),
            category: "Frontend".into(),
            icon: Some("code".into()),
        },
        StackItem {
            id: "stack-css".into(),
            name: "HTML & CSS".into(),
            category: "Frontend".into(),
            icon: Some("layers".into()),
        },
        StackItem {
            id: "stack-rust".into(),
            name: "Rust".into(),
            category: "Backend".into(),
            icon: Some("gear".into()),
        },
        StackItem {
            id: "stack-axum".into(),
            name: "Axum".into(),
            category: "Backend".into(),
            icon: Some("server".into()),
        },
        StackItem {
            id: "stack-cargo".into(),
            name: "Cargo".into(),
            category: "Build System".into(),
            icon: Some("box".into()),
        },
        StackItem {
            id: "stack-vite".into(),
            name: "Vite".into(),
            category: "Build System".into(),
            icon: Some("bolt".into()),
        },
        StackItem {
            id: "stack-sqlite".into(),
            name: "SQLite".into(),
            category: "Database & Infra".into(),
            icon: Some("database".into()),
        },
        StackItem {
            id: "stack-docker".into(),
            name: "Docker".into(),
            category: "Database & Infra".into(),
            icon: Some("box".into()),
        },
        StackItem {
            id: "stack-linux".into(),
            name: "Linux".into(),
            category: "Database & Infra".into(),
            icon: Some("terminal".into()),
        },
    ]
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CustomFont {
    pub id: String,
    pub name: String,
    pub url: String,
    pub format: String,
}

impl Default for PortfolioConfig {
    fn default() -> Self {
        Self {
            profile: Profile {
                name: "Raka Pratama".into(),
                tagline: "Systems & Frontend Engineer".into(),
                bio: "Building fast web tools, tactile interfaces, and compact services in Rust and TypeScript.".into(),
                location: "Jakarta, ID · Open to select work".into(),
                avatar_url: None,
            },
            links: vec![
                SocialLink {
                    id: "link-github".into(),
                    platform: "github".into(),
                    label: "GitHub".into(),
                    url: "https://github.com".into(),
                },
                SocialLink {
                    id: "link-x".into(),
                    platform: "x".into(),
                    label: "X / Twitter".into(),
                    url: "https://x.com".into(),
                },
                SocialLink {
                    id: "link-linkedin".into(),
                    platform: "linkedin".into(),
                    label: "LinkedIn".into(),
                    url: "https://linkedin.com".into(),
                },
                SocialLink {
                    id: "link-website".into(),
                    platform: "website".into(),
                    label: "Personal Journal".into(),
                    url: "https://example.com".into(),
                },
                SocialLink {
                    id: "link-email".into(),
                    platform: "email".into(),
                    label: "Email".into(),
                    url: "mailto:hello@example.com".into(),
                },
            ],
            stacks: default_stacks(),
            projects: vec![
                ProjectItem {
                    id: "proj-1".into(),
                    title: "Pulseboard".into(),
                    year: "2026".into(),
                    description: "Lightweight server telemetry dashboard streaming live metrics over Server-Sent Events.".into(),
                    tags: vec!["Rust".into(), "Axum".into(), "Canvas".into()],
                    live_url: Some("https://example.com/pulseboard".into()),
                    repo_url: Some("https://github.com".into()),
                    thumbnail_url: None,
                },
                ProjectItem {
                    id: "proj-2".into(),
                    title: "Kertas Type".into(),
                    year: "2025".into(),
                    description: "Browser-based specimen sheet tester for comparing variable font axes side by side.".into(),
                    tags: vec!["Typography".into(), "Vanilla JS".into(), "CSS".into()],
                    live_url: Some("https://example.com/kertas".into()),
                    repo_url: Some("https://github.com".into()),
                    thumbnail_url: None,
                },
                ProjectItem {
                    id: "proj-3".into(),
                    title: "Saku Notes".into(),
                    year: "2025".into(),
                    description: "Local-first markdown scratchpad with instant fuzzy search and single-file SQLite sync.".into(),
                    tags: vec!["SQLite".into(), "CLI".into(), "Offline".into()],
                    live_url: None,
                    repo_url: Some("https://github.com".into()),
                    thumbnail_url: None,
                },
            ],
            sites: SitesConfig::default(),
            theme: ThemeConfig {
                card_style: "minimal".into(),
                background_mode: "solid".into(),
                background_video_url: None,
                background_color: "#0f1012".into(),
                background_overlay: 0.45,
                video_muted: false,
                card_bg: "#16171a".into(),
                card_opacity: 0.82,
                card_blur: 18,
                card_radius: 16,
                text_color: "#f4f2ee".into(),
                accent_color: "#e0a458".into(),
                display_font: "Instrument Serif".into(),
                body_font: "Plus Jakarta Sans".into(),
                font_scale: "default".into(),
                custom_fonts: Vec::new(),
            },
            activity: ActivityConfig::default(),
        }
    }
}

/// Validates every field in `PortfolioConfig` before persisting to disk.
pub fn validate_config(cfg: &PortfolioConfig) -> Result<(), String> {
    validate_text("profile.name", &cfg.profile.name, 1, 80)?;
    validate_text("profile.tagline", &cfg.profile.tagline, 0, 120)?;
    validate_text("profile.bio", &cfg.profile.bio, 0, 400)?;
    validate_text("profile.location", &cfg.profile.location, 0, 100)?;
    validate_optional_url("profile.avatar_url", cfg.profile.avatar_url.as_deref(), false)?;

    if cfg.links.len() > MAX_LINKS {
        return Err(format!("Too many links (max {MAX_LINKS})"));
    }
    for (i, link) in cfg.links.iter().enumerate() {
        validate_text(&format!("links[{i}].id"), &link.id, 1, 64)?;
        validate_text(&format!("links[{i}].platform"), &link.platform, 1, 32)?;
        validate_text(&format!("links[{i}].label"), &link.label, 1, 60)?;
        if !is_safe_url(&link.url, true) {
            return Err(format!(
                "links[{i}].url must start with https://, http://, mailto:, or /uploads/"
            ));
        }
    }

    if cfg.stacks.len() > MAX_STACKS {
        return Err(format!("Too many stack items (max {MAX_STACKS})"));
    }
    for (i, item) in cfg.stacks.iter().enumerate() {
        validate_text(&format!("stacks[{i}].id"), &item.id, 1, 64)?;
        validate_text(&format!("stacks[{i}].name"), &item.name, 1, 48)?;
        validate_text(&format!("stacks[{i}].category"), &item.category, 0, 48)?;
        if let Some(icon) = &item.icon {
            validate_text(&format!("stacks[{i}].icon"), icon, 0, 32)?;
        }
    }

    if cfg.projects.len() > MAX_PROJECTS {
        return Err(format!("Too many projects (max {MAX_PROJECTS})"));
    }
    for (i, proj) in cfg.projects.iter().enumerate() {
        validate_text(&format!("projects[{i}].id"), &proj.id, 1, 64)?;
        validate_text(&format!("projects[{i}].title"), &proj.title, 1, 100)?;
        validate_text(&format!("projects[{i}].year"), &proj.year, 0, 32)?;
        validate_text(&format!("projects[{i}].description"), &proj.description, 0, 400)?;
        if proj.tags.len() > MAX_TAGS_PER_PROJECT {
            return Err(format!(
                "projects[{i}].tags exceeds max {MAX_TAGS_PER_PROJECT}"
            ));
        }
        for (j, tag) in proj.tags.iter().enumerate() {
            validate_text(&format!("projects[{i}].tags[{j}]"), tag, 1, 32)?;
        }
        validate_optional_url(&format!("projects[{i}].live_url"), proj.live_url.as_deref(), false)?;
        validate_optional_url(&format!("projects[{i}].repo_url"), proj.repo_url.as_deref(), false)?;
        validate_optional_url(
            &format!("projects[{i}].thumbnail_url"),
            proj.thumbnail_url.as_deref(),
            false,
        )?;
    }

    validate_text("sites.main_domain", &cfg.sites.main_domain, 0, 100)?;
    validate_optional_url("sites.main_url", cfg.sites.main_url.as_deref(), false)?;
    if cfg.sites.subdomains.len() > MAX_SUBDOMAINS {
        return Err(format!("Too many subdomains (max {MAX_SUBDOMAINS})"));
    }
    for (i, sub) in cfg.sites.subdomains.iter().enumerate() {
        validate_text(&format!("sites.subdomains[{i}].id"), &sub.id, 1, 64)?;
        validate_text(&format!("sites.subdomains[{i}].host"), &sub.host, 1, 100)?;
        validate_text(&format!("sites.subdomains[{i}].label"), &sub.label, 0, 80)?;
        if !is_safe_url(&sub.url, false) {
            return Err(format!(
                "sites.subdomains[{i}].url uses an unsupported or unsafe URL scheme"
            ));
        }
    }

    let t = &cfg.theme;
    if !matches!(t.card_style.as_str(), "minimal" | "cabinet" | "cafe" | "terminal") {
        return Err("theme.card_style must be 'minimal', 'cabinet', 'cafe', or 'terminal'".into());
    }

    if !matches!(
        cfg.activity.status.as_str(),
        "online" | "idle" | "busy" | "offline"
    ) {
        return Err("activity.status must be 'online', 'idle', 'busy', or 'offline'".into());
    }
    validate_text("activity.headline", &cfg.activity.headline, 0, 100)?;
    validate_text("activity.idle_text", &cfg.activity.idle_text, 0, 200)?;
    if !matches!(t.background_mode.as_str(), "video" | "solid") {
        return Err("theme.background_mode must be 'video' or 'solid'".into());
    }
    validate_optional_url(
        "theme.background_video_url",
        t.background_video_url.as_deref(),
        false,
    )?;
    validate_hex("theme.background_color", &t.background_color)?;
    validate_hex("theme.card_bg", &t.card_bg)?;
    validate_hex("theme.text_color", &t.text_color)?;
    validate_hex("theme.accent_color", &t.accent_color)?;

    if !t.background_overlay.is_finite() || !(0.0..=0.85).contains(&t.background_overlay) {
        return Err("theme.background_overlay must be between 0.0 and 0.85".into());
    }
    if !t.card_opacity.is_finite() || !(0.30..=1.0).contains(&t.card_opacity) {
        return Err("theme.card_opacity must be between 0.30 and 1.0".into());
    }
    if t.card_blur > 32 {
        return Err("theme.card_blur must be <= 32".into());
    }
    if t.card_radius > 28 {
        return Err("theme.card_radius must be <= 28".into());
    }

    validate_text("theme.display_font", &t.display_font, 1, 80)?;
    validate_text("theme.body_font", &t.body_font, 1, 80)?;
    if !matches!(t.font_scale.as_str(), "compact" | "default" | "comfortable") {
        return Err("theme.font_scale must be 'compact', 'default', or 'comfortable'".into());
    }

    if t.custom_fonts.len() > MAX_CUSTOM_FONTS {
        return Err(format!("Too many custom fonts (max {MAX_CUSTOM_FONTS})"));
    }
    for (i, font) in t.custom_fonts.iter().enumerate() {
        validate_text(&format!("theme.custom_fonts[{i}].id"), &font.id, 1, 64)?;
        validate_text(&format!("theme.custom_fonts[{i}].name"), &font.name, 1, 80)?;
        if !is_safe_url(&font.url, false) {
            return Err(format!("theme.custom_fonts[{i}].url is invalid"));
        }
        if !matches!(font.format.as_str(), "woff2" | "woff" | "truetype" | "opentype") {
            return Err(format!("theme.custom_fonts[{i}].format is invalid"));
        }
    }

    Ok(())
}

fn validate_text(field: &str, value: &str, min_chars: usize, max_chars: usize) -> Result<(), String> {
    let trimmed_len = value.trim().chars().count();
    if min_chars > 0 && trimmed_len < min_chars {
        return Err(format!("{field} cannot be empty"));
    }
    if value.chars().count() > max_chars {
        return Err(format!("{field} exceeds maximum length of {max_chars}"));
    }
    Ok(())
}

fn validate_optional_url(field: &str, url: Option<&str>, allow_mailto: bool) -> Result<(), String> {
    if let Some(raw) = url
        && !raw.trim().is_empty()
        && !is_safe_url(raw, allow_mailto)
    {
        return Err(format!("{field} uses an unsupported or unsafe URL scheme"));
    }
    Ok(())
}

fn validate_hex(field: &str, color: &str) -> Result<(), String> {
    if !is_valid_hex_color(color) {
        return Err(format!("{field} must be a 6-digit hex color like #16171a"));
    }
    Ok(())
}

pub fn is_valid_hex_color(s: &str) -> bool {
    let bytes = s.as_bytes();
    bytes.len() == 7 && bytes[0] == b'#' && bytes[1..].iter().all(|b| b.is_ascii_hexdigit())
}

pub fn is_safe_url(url: &str, allow_mailto: bool) -> bool {
    let trimmed = url.trim();
    if trimmed.is_empty() || trimmed.len() > 2048 {
        return false;
    }
    if trimmed.chars().any(|c| c.is_control()) {
        return false;
    }
    let lower = trimmed.to_ascii_lowercase();
    if lower.starts_with("https://") || lower.starts_with("http://") {
        return true;
    }
    if allow_mailto && lower.starts_with("mailto:") && trimmed.len() > 7 {
        return true;
    }
    if let Some(rest) = trimmed.strip_prefix("/uploads/") {
        return !rest.is_empty()
            && !rest.contains("..")
            && !rest.contains('\\')
            && rest
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'));
    }
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_config_is_valid() {
        let cfg = PortfolioConfig::default();
        assert!(validate_config(&cfg).is_ok());
    }

    #[test]
    fn rejects_javascript_and_data_urls() {
        let mut cfg = PortfolioConfig::default();
        cfg.links[0].url = "javascript:alert(1)".into();
        assert!(validate_config(&cfg).is_err());

        let mut cfg2 = PortfolioConfig::default();
        cfg2.profile.avatar_url = Some("data:text/html,<script>alert(1)</script>".into());
        assert!(validate_config(&cfg2).is_err());

        let mut cfg3 = PortfolioConfig::default();
        cfg3.projects[0].live_url = Some("/uploads/../etc/passwd".into());
        assert!(validate_config(&cfg3).is_err());
    }

    #[test]
    fn rejects_invalid_theme_values() {
        let mut cfg = PortfolioConfig::default();
        cfg.theme.card_opacity = 0.1;
        assert!(validate_config(&cfg).is_err());

        let mut cfg2 = PortfolioConfig::default();
        cfg2.theme.accent_color = "red".into();
        assert!(validate_config(&cfg2).is_err());

        let mut cfg3 = PortfolioConfig::default();
        cfg3.theme.card_blur = 64;
        assert!(validate_config(&cfg3).is_err());

        let mut cfg4 = PortfolioConfig::default();
        cfg4.theme.card_style = "cafe".into();
        assert!(validate_config(&cfg4).is_ok());
        cfg4.theme.card_style = "cabinet".into();
        assert!(validate_config(&cfg4).is_ok());
        cfg4.theme.card_style = "terminal".into();
        assert!(validate_config(&cfg4).is_ok());
        cfg4.theme.card_style = "unknown".into();
        assert!(validate_config(&cfg4).is_err());
    }

    #[test]
    fn validates_sites_and_subdomains() {
        let mut cfg = PortfolioConfig::default();
        cfg.sites.main_domain = "vulnstack.xyz".into();
        cfg.sites.main_url = Some("https://vulnstack.xyz".into());
        cfg.sites.subdomains.push(SubdomainItem {
            id: "sub-1".into(),
            host: "blog.vulnstack.xyz".into(),
            label: "Notes".into(),
            url: "https://blog.vulnstack.xyz".into(),
        });
        assert!(validate_config(&cfg).is_ok());

        cfg.sites.subdomains[0].url = "javascript:alert(1)".into();
        assert!(validate_config(&cfg).is_err());
    }
}
