import { createIcon, createStrokeSocialIcon } from "./icons.js";
import { resolveFontStack, syncFonts } from "./fonts.js";

let currentVideoSrc = "";
let unmuteOnFirstGestureAttached = false;

export function isSafeUrl(url, allowMailto = false) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("https://") || lower.startsWith("http://")) return true;
  if (allowMailto && lower.startsWith("mailto:") && trimmed.length > 7) return true;
  if (trimmed.startsWith("/uploads/") && !trimmed.includes("..")) return true;
  return false;
}

function hexToRgbTriplet(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex || "");
  if (!match) return "22, 23, 26";
  const num = parseInt(match[1], 16);
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

function getInitials(name) {
  const parts = (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function renderPortfolio(config) {
  if (!config) return;
  applyTheme(config.theme);
  renderProfile(config.profile);
  renderLinks(config.links || []);
  renderProjects(config.projects || [], config.theme?.card_style || "minimal");
  renderFooter(config.profile);
  document.title = config.profile?.name
    ? `${config.profile.name} — Portfolio`
    : "Card My Name — Portfolio";
}

export function applyTheme(theme) {
  if (!theme) return;
  const root = document.documentElement;
  const style = theme.card_style || "minimal";

  root.dataset.cardStyle = style;
  const hanger = document.getElementById("project-hanger");
  if (hanger) {
    hanger.dataset.cardStyle = style;
  }
  syncCardStyleMotifs(style);

  root.style.setProperty("--bg-color", theme.background_color || "#0f1012");
  root.style.setProperty("--bg-overlay", String(theme.background_overlay ?? 0.45));
  root.style.setProperty("--card-bg-rgb", hexToRgbTriplet(theme.card_bg));
  root.style.setProperty("--card-opacity", String(theme.card_opacity ?? 0.82));
  root.style.setProperty("--card-blur", `${theme.card_blur ?? 18}px`);
  root.style.setProperty("--card-radius", `${theme.card_radius ?? 16}px`);
  root.style.setProperty("--text-color", theme.text_color || "#f4f2ee");
  root.style.setProperty("--accent-color", theme.accent_color || "#e0a458");

  const scaleMap = { compact: "14.5px", default: "16px", comfortable: "17.5px" };
  root.style.setProperty("--base-size", scaleMap[theme.font_scale] || "16px");

  syncFonts(theme);
  root.style.setProperty(
    "--font-display",
    resolveFontStack(theme.display_font, theme.custom_fonts)
  );
  root.style.setProperty(
    "--font-body",
    resolveFontStack(theme.body_font, theme.custom_fonts)
  );

  syncBackgroundVideo(theme);
}

function syncCardStyleMotifs(style) {
  const headerIcon = document.getElementById("drawer-header-icon");
  const drawerHeading = document.getElementById("drawer-heading");
  const handleIcon = document.getElementById("drawer-handle-icon");
  const handleLabel = document.getElementById("drawer-handle-label");

  if (!headerIcon || !drawerHeading || !handleIcon || !handleLabel) return;

  if (style === "terminal") {
    headerIcon.replaceChildren(createIcon("prompt"));
    headerIcon.hidden = false;
    drawerHeading.textContent = "menu/project";
    handleIcon.replaceChildren(createIcon("terminal"));
    handleIcon.hidden = false;
    handleLabel.textContent = "Project";
  } else if (style === "cafe") {
    headerIcon.replaceChildren(createIcon("coffee"));
    headerIcon.hidden = false;
    drawerHeading.textContent = "Menu · Project";
    handleIcon.replaceChildren(createIcon("coffee"));
    handleIcon.hidden = false;
    handleLabel.textContent = "Project";
  } else if (style === "cabinet") {
    headerIcon.replaceChildren(createIcon("drawer"));
    headerIcon.hidden = false;
    drawerHeading.textContent = "Archive Drawer";
    handleIcon.replaceChildren(createIcon("folder"));
    handleIcon.hidden = false;
    handleLabel.textContent = "Project";
  } else {
    headerIcon.replaceChildren(createIcon("folder"));
    headerIcon.hidden = false;
    drawerHeading.textContent = "Project";
    handleIcon.replaceChildren(createIcon("folder"));
    handleIcon.hidden = false;
    handleLabel.textContent = "Project";
  }
}

function renderFooter(profile) {
  const captionEl = document.getElementById("footer-caption");
  if (!captionEl) return;

  const owner = profile?.name || "Card My Name";
  const segments = ["Freshly Brewed", owner, "Coffee, Bread & Projects"];
  captionEl.replaceChildren();

  segments.forEach((part, idx) => {
    captionEl.appendChild(document.createTextNode(part));
    if (idx < segments.length - 1) {
      captionEl.appendChild(document.createTextNode(" "));
      const dot = document.createElement("span");
      dot.className = "footer-dot";
      dot.setAttribute("aria-hidden", "true");
      dot.textContent = "·";
      captionEl.appendChild(dot);
      captionEl.appendChild(document.createTextNode(" "));
    }
  });
}

function syncBackgroundVideo(theme) {
  const videoEl = document.getElementById("bg-video");
  const controlsEl = document.getElementById("video-controls");
  const playBtn = document.getElementById("video-play-btn");
  const muteBtn = document.getElementById("video-mute-btn");
  if (!videoEl || !controlsEl) return;

  const hasVideo =
    theme.background_mode === "video" && isSafeUrl(theme.background_video_url, false);

  if (!hasVideo) {
    if (currentVideoSrc) {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.load();
      currentVideoSrc = "";
    }
    videoEl.hidden = true;
    controlsEl.hidden = true;
    return;
  }

  videoEl.hidden = false;
  controlsEl.hidden = false;
  const wantMuted = Boolean(theme.video_muted);
  videoEl.muted = wantMuted;

  const nextUrl = theme.background_video_url.trim();
  if (currentVideoSrc !== nextUrl) {
    currentVideoSrc = nextUrl;
    videoEl.src = nextUrl;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion) {
      videoEl
        .play()
        .then(() => syncVideoButtons(videoEl, playBtn, muteBtn))
        .catch(() => {
          // Browser blocked autoplay with sound: start muted immediately and unmute on first user interaction
          if (!wantMuted) {
            videoEl.muted = true;
            videoEl.play().catch(() => {});
            syncVideoButtons(videoEl, playBtn, muteBtn);
            if (!unmuteOnFirstGestureAttached) {
              unmuteOnFirstGestureAttached = true;
              const unlockAudio = () => {
                unmuteOnFirstGestureAttached = false;
                if (!videoEl.hidden && videoEl.muted) {
                  videoEl.muted = false;
                  videoEl.play().catch(() => {});
                  syncVideoButtons(videoEl, playBtn, muteBtn);
                }
              };
              document.addEventListener("pointerdown", unlockAudio, { once: true });
              document.addEventListener("keydown", unlockAudio, { once: true });
            }
          }
        });
    }
  }

  syncVideoButtons(videoEl, playBtn, muteBtn);
}

export function syncVideoButtons(videoEl, playBtn, muteBtn) {
  if (playBtn) {
    playBtn.replaceChildren(createIcon(videoEl.paused ? "play" : "pause"));
    playBtn.setAttribute(
      "aria-label",
      videoEl.paused ? "Play background video" : "Pause background video"
    );
  }
  if (muteBtn) {
    muteBtn.replaceChildren(createIcon(videoEl.muted ? "mute" : "volume"));
    muteBtn.setAttribute(
      "aria-label",
      videoEl.muted ? "Unmute background video" : "Mute background video"
    );
  }
}

function renderProfile(profile) {
  const nameEl = document.getElementById("profile-name");
  const taglineEl = document.getElementById("profile-tagline");
  const locationEl = document.getElementById("profile-location");
  const bioEl = document.getElementById("profile-bio");
  const avatarImg = document.getElementById("avatar-img");
  const avatarInitials = document.getElementById("avatar-initials");

  const name = profile?.name || "Your Name";
  nameEl.textContent = name;

  taglineEl.textContent = profile?.tagline || "";
  taglineEl.hidden = !profile?.tagline;

  locationEl.replaceChildren();
  if (profile?.location) {
    const pin = createIcon("mapPin");
    pin.classList.add("profile-location__icon");
    locationEl.appendChild(pin);
    locationEl.appendChild(document.createTextNode(profile.location));
    locationEl.hidden = false;
  } else {
    locationEl.hidden = true;
  }

  bioEl.textContent = profile?.bio || "";
  bioEl.hidden = !profile?.bio;

  avatarInitials.textContent = getInitials(name);
  if (isSafeUrl(profile?.avatar_url, false)) {
    avatarImg.src = profile.avatar_url;
    avatarImg.alt = `${name} profile photo`;
    avatarImg.hidden = false;
    avatarInitials.hidden = true;
  } else {
    avatarImg.removeAttribute("src");
    avatarImg.hidden = true;
    avatarInitials.hidden = false;
  }
}

function renderLinks(links) {
  const dock = document.getElementById("social-dock");
  const wrap = document.getElementById("social-dock-wrap");
  dock.replaceChildren();

  const safeLinks = links.filter((link) => isSafeUrl(link.url, true));
  const empty = safeLinks.length === 0;
  dock.hidden = empty;
  if (wrap) wrap.hidden = empty;

  safeLinks.forEach((link, idx) => {
    const a = document.createElement("a");
    a.className = "social-link";
    if (link.platform === "email") {
      a.classList.add("social-link--email");
    }
    a.style.setProperty("--i", String(idx));
    a.href = link.url;
    if (!link.url.toLowerCase().startsWith("mailto:")) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    const label = link.label || link.platform || "Link";
    a.setAttribute("aria-label", label);
    a.dataset.label = label;
    a.appendChild(createStrokeSocialIcon(link.platform));
    dock.appendChild(a);
  });
}

function renderProjects(projects, cardStyle = "minimal") {
  const listEl = document.getElementById("project-list");
  const emptyEl = document.getElementById("project-empty");
  const countEl = document.getElementById("drawer-count");
  const headerCountEl = document.getElementById("drawer-header-count");

  listEl.replaceChildren();
  if (countEl) countEl.textContent = String(projects.length);
  if (headerCountEl) {
    headerCountEl.textContent =
      projects.length === 1 ? "1 item" : `${projects.length} items`;
  }

  if (projects.length === 0) {
    emptyEl.hidden = false;
    return;
  }
  emptyEl.hidden = true;

  projects.forEach((proj, idx) => {
    const li = document.createElement("li");
    li.className = "project-item";

    if (isSafeUrl(proj.thumbnail_url, false)) {
      const img = document.createElement("img");
      img.className = "project-item__thumb";
      img.src = proj.thumbnail_url;
      img.alt = `${proj.title} preview`;
      img.loading = "lazy";
      li.appendChild(img);
    }

    const top = document.createElement("div");
    top.className = "project-item__top";

    const titleWrap = document.createElement("div");
    titleWrap.className = "project-item__title-wrap";
    if (cardStyle === "cabinet") {
      const iconWrap = document.createElement("span");
      iconWrap.className = "project-item__motif-icon";
      iconWrap.appendChild(createIcon("folder"));
      titleWrap.appendChild(iconWrap);
    } else if (cardStyle === "cafe") {
      const num = document.createElement("span");
      num.className = "project-item__menu-no";
      num.textContent = `${String(idx + 1).padStart(2, "0")}.`;
      titleWrap.appendChild(num);
    } else if (cardStyle === "terminal") {
      const num = document.createElement("span");
      num.className = "project-item__menu-no";
      num.textContent = String(idx + 1).padStart(2, "0");
      titleWrap.appendChild(num);
    }

    const title = document.createElement("h3");
    title.className = "project-item__title";
    title.textContent = proj.title || "Untitled Project";
    titleWrap.appendChild(title);
    top.appendChild(titleWrap);

    if ((cardStyle === "cafe" || cardStyle === "terminal") && proj.year) {
      const leader = document.createElement("span");
      leader.className = "project-item__leader";
      leader.setAttribute("aria-hidden", "true");
      top.appendChild(leader);
    }

    if (proj.year) {
      const year = document.createElement("span");
      year.className = "project-item__year";
      year.textContent = proj.year;
      top.appendChild(year);
    }
    li.appendChild(top);

    if (proj.description) {
      const desc = document.createElement("p");
      desc.className = "project-item__desc";
      desc.textContent = proj.description;
      li.appendChild(desc);
    }

    const hasTags = Array.isArray(proj.tags) && proj.tags.length > 0;
    const hasLive = isSafeUrl(proj.live_url, false);
    const hasRepo = isSafeUrl(proj.repo_url, false);

    if (hasTags || hasLive || hasRepo) {
      const meta = document.createElement("div");
      meta.className = "project-item__meta";

      const tagsEl = document.createElement("div");
      tagsEl.className = "project-item__tags";
      if (hasTags) {
        for (const tag of proj.tags) {
          const span = document.createElement("span");
          span.className = "project-item__tag";
          span.textContent = tag;
          tagsEl.appendChild(span);
        }
      }
      meta.appendChild(tagsEl);

      if (hasLive || hasRepo) {
        const linksEl = document.createElement("div");
        linksEl.className = "project-item__links";

        if (hasLive) {
          linksEl.appendChild(
            buildProjectLink(
              cardStyle === "terminal" ? "live" : "Live",
              proj.live_url,
              cardStyle === "terminal" ? "arrowUpRight" : "external",
              cardStyle === "terminal"
            )
          );
        }
        if (hasRepo) {
          linksEl.appendChild(
            buildProjectLink(
              cardStyle === "terminal" ? "code" : "Code",
              proj.repo_url,
              cardStyle === "terminal" ? "code" : "external",
              cardStyle === "terminal"
            )
          );
        }
        meta.appendChild(linksEl);
      }

      li.appendChild(meta);
    }

    listEl.appendChild(li);
  });
}

function buildProjectLink(label, url, iconName = "external", iconFirst = false) {
  const a = document.createElement("a");
  a.className = "project-item__link";
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  const text = document.createElement("span");
  text.textContent = label;
  const icon = createIcon(iconName);
  if (iconFirst) {
    a.appendChild(icon);
    a.appendChild(text);
  } else {
    a.appendChild(text);
    a.appendChild(icon);
  }
  return a;
}
