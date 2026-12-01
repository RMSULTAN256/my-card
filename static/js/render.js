import { createIcon, createStrokeSocialIcon, createTechIcon } from "./icons.js?v=20261130u";
import { resolveFontStack, syncFonts } from "./fonts.js?v=20261130u";

let currentVideoSrc = "";
let lastThemeMuted = null;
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
  const style = config.theme?.card_style || "minimal";
  applyTheme(config.theme);
  renderProfile(config.profile);
  renderLinks(config.links || []);
  renderStacks(config.stacks || [], style);
  renderProjects(config.projects || [], style, config);
  renderSites(config.sites);
  renderActivityStatus(config.activity);
  renderFooter(config.profile);
  document.title = (config.profile?.name || "").trim() || "Linx";
}

export function applyTheme(theme) {
  if (!theme) return;
  const root = document.documentElement;
  const style = theme.card_style || "minimal";

  root.dataset.cardStyle = style;
  const sections = document.getElementById("content-sections");
  if (sections) {
    sections.dataset.cardStyle = style;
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
  const stackIcon = document.getElementById("stack-header-icon");
  const stackHeading = document.getElementById("stack-heading");
  const projIcon = document.getElementById("projects-header-icon");
  const projHeading = document.getElementById("projects-heading");

  if (!stackIcon || !stackHeading || !projIcon || !projHeading) return;

  if (style === "terminal") {
    stackIcon.replaceChildren(createIcon("prompt"));
    stackHeading.textContent = "stack";
    projIcon.replaceChildren(createIcon("prompt"));
    projHeading.textContent = "menu/projects";
  } else if (style === "cafe") {
    stackIcon.replaceChildren(createIcon("coffeeBean"));
    stackHeading.textContent = "Stack";
    projIcon.replaceChildren(createIcon("coffee"));
    projHeading.textContent = "Menu · Projects";
  } else if (style === "cabinet") {
    stackIcon.replaceChildren(createIcon("drawer"));
    stackHeading.textContent = "Stack";
    projIcon.replaceChildren(createIcon("folder"));
    projHeading.textContent = "Archive · Projects";
  } else {
    stackIcon.replaceChildren(createIcon("code"));
    stackHeading.textContent = "Stack";
    projIcon.replaceChildren(createIcon("folder"));
    projHeading.textContent = "Projects";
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
  // Only overwrite videoEl.muted on first load or when the Theme setting itself changed,
  // so unrelated Setup edits (+ Add Project, etc.) never undo a manual mute toggle.
  if (lastThemeMuted !== wantMuted) {
    lastThemeMuted = wantMuted;
    videoEl.muted = wantMuted;
    delete videoEl.dataset.userMuted;
  }

  const nextUrl = theme.background_video_url.trim();
  if (currentVideoSrc !== nextUrl) {
    currentVideoSrc = nextUrl;
    const savedVol = Number(localStorage.getItem("cmn_video_volume"));
    if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1) {
      videoEl.volume = savedVol;
    } else {
      videoEl.volume = 0.7;
    }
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
                document.removeEventListener("pointerdown", unlockAudio);
                document.removeEventListener("keydown", unlockAudio);
                if (!videoEl.hidden && videoEl.muted && videoEl.dataset.userMuted !== "true") {
                  videoEl.muted = false;
                  if (videoEl.volume === 0) videoEl.volume = 0.7;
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
  const sliderEl = document.getElementById("video-volume-slider");
  const pctEl = document.getElementById("video-volume-pct");

  if (playBtn) {
    playBtn.replaceChildren(createIcon(videoEl.paused ? "play" : "pause"));
    playBtn.setAttribute(
      "aria-label",
      videoEl.paused ? "Play background video" : "Pause background video"
    );
  }

  const effectiveVol = videoEl.muted ? 0 : Math.round(videoEl.volume * 100);
  if (muteBtn) {
    const iconName =
      effectiveVol === 0 ? "mute" : effectiveVol <= 50 ? "volumeLow" : "volume";
    muteBtn.replaceChildren(createIcon(iconName));
    muteBtn.setAttribute(
      "aria-label",
      effectiveVol === 0 ? "Unmute background video" : "Mute background video"
    );
  }
  if (sliderEl) {
    sliderEl.value = String(effectiveVol);
    sliderEl.style.setProperty("--vol-pct", `${effectiveVol}%`);
  }
  if (pctEl) {
    pctEl.textContent = `${effectiveVol}%`;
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

  const initials = getInitials(name);
  const hasAvatar = isSafeUrl(profile?.avatar_url, false);
  const avatarSlots = [
    [avatarImg, avatarInitials],
    [document.getElementById("stack-avatar-img"), document.getElementById("stack-avatar-initials")],
    [document.getElementById("project-avatar-img"), document.getElementById("project-avatar-initials")],
    [document.getElementById("sites-avatar-img"), document.getElementById("sites-avatar-initials")],
    [document.getElementById("flying-avatar-img"), document.getElementById("flying-avatar-initials")],
  ];

  for (const [imgEl, initEl] of avatarSlots) {
    if (!imgEl || !initEl) continue;
    initEl.textContent = initials;
    if (hasAvatar) {
      imgEl.src = profile.avatar_url;
      imgEl.alt = `${name} profile photo`;
      imgEl.hidden = false;
      initEl.hidden = true;
    } else {
      imgEl.removeAttribute("src");
      imgEl.hidden = true;
      initEl.hidden = false;
    }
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

function renderStacks(stacks) {
  const leftCol = document.getElementById("stack-col-left");
  const rightCol = document.getElementById("stack-col-right");
  const emptyEl = document.getElementById("stack-empty");
  const countEl = document.getElementById("stack-count");
  if (!leftCol || !rightCol) return;

  leftCol.replaceChildren();
  rightCol.replaceChildren();
  if (countEl) {
    countEl.textContent =
      stacks.length === 1 ? "1 tool" : `${stacks.length} tools`;
  }

  if (stacks.length === 0) {
    if (emptyEl) emptyEl.hidden = false;
    requestAnimationFrame(() => drawStackBranchLines());
    return;
  }
  if (emptyEl) emptyEl.hidden = true;

  // Group stack items by category while preserving insertion order
  const groups = new Map();
  for (const item of stacks) {
    const cat = (item.category || "").trim() || "General";
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push(item);
  }

  let staggerIdx = 0;
  let groupIdx = 0;
  for (const [category, items] of groups.entries()) {
    const isLeft = groupIdx % 2 === 0;
    const isTop = groupIdx < 2;
    const groupEl = document.createElement("div");
    groupEl.className = "stack-group";
    groupEl.dataset.side = isLeft ? "left" : "right";
    groupEl.dataset.row = isTop ? "top" : "bottom";
    groupEl.style.setProperty("--group-idx", String(groupIdx++));

    const title = document.createElement("h3");
    title.className = "stack-group__title";
    title.textContent = category;
    groupEl.appendChild(title);

    const list = document.createElement("ul");
    list.className = "stack-chips";

    for (const item of items) {
      const li = document.createElement("li");
      li.className = "stack-chip";
      li.style.setProperty("--stagger", String(staggerIdx++));

      const iconWrap = document.createElement("span");
      iconWrap.className = "stack-chip__icon";
      iconWrap.appendChild(createTechIcon(item.name, category, item.icon));
      li.appendChild(iconWrap);

      const name = document.createElement("span");
      name.className = "stack-chip__name";
      name.textContent = item.name || "Tool";
      li.appendChild(name);

      list.appendChild(li);
    }

    groupEl.appendChild(list);
    (isLeft ? leftCol : rightCol).appendChild(groupEl);
  }

  requestAnimationFrame(() => drawStackBranchLines());
}

export function drawStackBranchLines() {
  const stageEl = document.querySelector(".stack-stage");
  const svg = document.getElementById("stack-branch-lines");
  const anchor = document.getElementById("stack-avatar-anchor");
  if (!stageEl || !svg || !anchor) return;

  const box = stageEl.getBoundingClientRect();
  if (box.width < 10 || box.height < 10 || window.innerWidth <= 820) {
    svg.replaceChildren();
    return;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  svg.replaceChildren();

  const groups = stageEl.querySelectorAll(".stack-group");
  if (groups.length === 0) return;

  const defs = document.createElementNS(SVG_NS, "defs");
  const filter = document.createElementNS(SVG_NS, "filter");
  filter.setAttribute("id", "stack-branch-glow");
  filter.setAttribute("x", "-30%");
  filter.setAttribute("y", "-30%");
  filter.setAttribute("width", "160%");
  filter.setAttribute("height", "160%");
  const blur = document.createElementNS(SVG_NS, "feGaussianBlur");
  blur.setAttribute("stdDeviation", "3.4");
  blur.setAttribute("result", "blur");
  const merge = document.createElementNS(SVG_NS, "feMerge");
  const m1 = document.createElementNS(SVG_NS, "feMergeNode");
  m1.setAttribute("in", "blur");
  const m2 = document.createElementNS(SVG_NS, "feMergeNode");
  m2.setAttribute("in", "SourceGraphic");
  merge.append(m1, m2);
  filter.append(blur, merge);
  defs.appendChild(filter);
  svg.appendChild(defs);

  const offsetInStage = (el) => {
    let left = 0;
    let top = 0;
    let cur = el;
    while (cur && cur !== stageEl) {
      left += cur.offsetLeft;
      top += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return { left, top, width: el.offsetWidth, height: el.offsetHeight };
  };

  const anchorBox = offsetInStage(anchor);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const accentHex =
    getComputedStyle(document.documentElement).getPropertyValue("--accent-color").trim() ||
    "#f0a44b";

  groups.forEach((group, idx) => {
    const g = offsetInStage(group);
    const isLeft = group.dataset.side === "left";
    const isTop = group.dataset.row === "top";

    const startX = isLeft ? anchorBox.left - 3 : anchorBox.left + anchorBox.width + 3;
    const startY = anchorBox.top + anchorBox.height * (isTop ? 0.34 : 0.66);
    const endX = isLeft ? g.left + g.width + 1 : g.left - 1;
    const endY = g.top + g.height * 0.5;

    // Sleek S-curve radiating from center avatar outward to each quadrant card
    const dx = endX - startX;
    const c1x = startX + dx * 0.48;
    const c1y = startY;
    const c2x = startX + dx * 0.52;
    const c2y = endY;
    const d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`;
    const gradId = `stack-beam-grad-${idx}`;

    // Soft ambient optical-fiber glow rail
    const halo = document.createElementNS(SVG_NS, "path");
    halo.setAttribute("d", d);
    halo.setAttribute("class", "stack-branch-halo");
    halo.style.setProperty("--branch-idx", String(idx));
    svg.appendChild(halo);

    // Main fiber-optic rail that stretches smoothly out from the profile photo
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", "stack-branch-path");
    path.style.setProperty("--branch-idx", String(idx));
    svg.appendChild(path);

    const len = typeof path.getTotalLength === "function" ? Math.ceil(path.getTotalLength()) : 280;
    path.style.setProperty("--path-len", String(len));
    halo.style.setProperty("--path-len", String(len));

    // Silky traveling gradient shimmer flowing directly inside the line stroke (idle phase)
    if (!reducedMotion) {
      const dur = "3.4s";
      const grad = document.createElementNS(SVG_NS, "linearGradient");
      grad.setAttribute("id", gradId);
      grad.setAttribute("gradientUnits", "userSpaceOnUse");
      grad.setAttribute("x1", startX.toFixed(1));
      grad.setAttribute("y1", startY.toFixed(1));
      grad.setAttribute("x2", endX.toFixed(1));
      grad.setAttribute("y2", endY.toFixed(1));

      const stopSpecs = [
        { from: -0.45, to: 1.0, color: accentHex, opacity: "0" },
        { from: -0.25, to: 1.2, color: accentHex, opacity: "0.75" },
        { from: -0.08, to: 1.37, color: "#fff3db", opacity: "0.98" },
        { from: 0.09, to: 1.54, color: accentHex, opacity: "0.75" },
        { from: 0.29, to: 1.74, color: accentHex, opacity: "0" },
      ];

      for (const s of stopSpecs) {
        const stop = document.createElementNS(SVG_NS, "stop");
        stop.setAttribute("offset", String(s.from));
        stop.setAttribute("stop-color", s.color);
        stop.setAttribute("stop-opacity", s.opacity);

        const anim = document.createElementNS(SVG_NS, "animate");
        anim.setAttribute("attributeName", "offset");
        anim.setAttribute("values", `${s.from};${s.to}`);
        anim.setAttribute("dur", dur);
        anim.setAttribute("begin", "indefinite");
        anim.setAttribute("repeatCount", "indefinite");
        anim.setAttribute("calcMode", "spline");
        anim.setAttribute("keyTimes", "0;1");
        anim.setAttribute("keySplines", "0.4 0 0.25 1");
        anim.setAttribute("class", "stack-beam-anim");
        anim.dataset.beamIdx = String(idx);

        stop.appendChild(anim);
        grad.appendChild(stop);
      }

      defs.appendChild(grad);

      const sheen = document.createElementNS(SVG_NS, "path");
      sheen.setAttribute("d", d);
      sheen.setAttribute("class", "stack-branch-sheen");
      sheen.setAttribute("stroke", `url(#${gradId})`);
      sheen.setAttribute("filter", "url(#stack-branch-glow)");
      svg.appendChild(sheen);
    }

    // Steady endpoint anchor dot
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("cx", endX.toFixed(1));
    dot.setAttribute("cy", endY.toFixed(1));
    dot.setAttribute("r", "3");
    dot.setAttribute("class", "stack-branch-dot");
    dot.style.setProperty("--branch-idx", String(idx));
    svg.appendChild(dot);
  });
}

let sparkTimers = [];

export function stopStackIdleSparks() {
  for (const id of sparkTimers) clearTimeout(id);
  sparkTimers = [];
  const svg = document.getElementById("stack-branch-lines");
  if (!svg) return;
  svg.querySelectorAll(".stack-beam-anim").forEach((a) => {
    if (typeof a.endElement === "function") {
      try {
        a.endElement();
      } catch {
        // ignore if not active
      }
    }
  });
}

export function startStackIdleSparks() {
  stopStackIdleSparks();
  const svg = document.getElementById("stack-branch-lines");
  if (!svg) return;
  const byIdx = new Map();
  svg.querySelectorAll(".stack-beam-anim").forEach((a) => {
    const idx = Number(a.dataset.beamIdx || 0);
    if (!byIdx.has(idx)) byIdx.set(idx, []);
    byIdx.get(idx).push(a);
  });
  for (const [idx, anims] of byIdx.entries()) {
    const id = setTimeout(() => {
      anims.forEach((a) => {
        if (typeof a.beginElement === "function") a.beginElement();
      });
    }, idx * 420);
    sparkTimers.push(id);
  }
}

function extractGithubIdentity(config) {
  const links = Array.isArray(config?.links) ? config.links : [];
  const gh = links.find(
    (l) =>
      l.platform === "github" ||
      (typeof l.url === "string" && l.url.toLowerCase().includes("github.com"))
  );
  let url = gh && isSafeUrl(gh.url, false) ? gh.url : "https://github.com";
  let handle = "";
  if (gh?.url) {
    try {
      const parsed = new URL(gh.url);
      const seg = parsed.pathname.split("/").filter(Boolean)[0];
      if (seg) handle = `@${seg}`;
    } catch {
      // fallback below
    }
  }
  if (!handle) {
    const rawName = (config?.profile?.name || "GitHub").trim();
    handle = rawName;
  }
  return { handle, url };
}

function renderProjects(projects, cardStyle = "minimal", config = null) {
  const diagramEl = document.getElementById("project-diagram");
  const leftCol = document.getElementById("project-col-left");
  const rightCol = document.getElementById("project-col-right");
  const hubWrap = document.getElementById("project-hub");
  const emptyEl = document.getElementById("project-empty");
  const headerCountEl = document.getElementById("projects-count");
  if (!diagramEl || !leftCol || !rightCol || !hubWrap) return;

  leftCol.replaceChildren();
  rightCol.replaceChildren();

  if (headerCountEl) {
    headerCountEl.textContent =
      projects.length === 1 ? "1 item" : `${projects.length} items`;
  }

  // Always keep diagram visible so the center profile avatar docks cleanly even with 0 projects
  diagramEl.hidden = false;
  const isEmpty = projects.length === 0;
  diagramEl.classList.toggle("is-empty", isEmpty);
  if (emptyEl) emptyEl.hidden = !isEmpty;

  // Render GitHub handle link cleanly beneath the center profile avatar
  const gh = extractGithubIdentity(config);
  const hubLink = document.getElementById("project-hub-link");
  if (hubLink) {
    hubLink.replaceChildren();
    hubLink.href = gh.url;
    hubLink.setAttribute("aria-label", `GitHub ${gh.handle}`);

    const hubIcon = document.createElement("span");
    hubIcon.className = "project-hub__github-icon";
    hubIcon.appendChild(createStrokeSocialIcon("github"));
    hubLink.appendChild(hubIcon);

    const hubName = document.createElement("span");
    hubName.className = "project-hub__github-name";
    hubName.textContent = gh.handle;
    hubLink.appendChild(hubName);
  }

  if (isEmpty) {
    const svg = document.getElementById("project-diagram-lines");
    if (svg) svg.replaceChildren();
    return;
  }

  // Distribute project boxes around the GitHub hub (left & right columns)
  projects.forEach((proj, idx) => {
    const nodeId = `proj-node-${idx}`;
    const card = document.createElement("article");
    card.className = "project-item diagram-node";
    card.dataset.nodeId = nodeId;
    card.dataset.side = idx % 2 === 0 ? "left" : "right";
    card.style.setProperty("--node-idx", String(idx));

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
    card.appendChild(top);

    if (proj.description) {
      const desc = document.createElement("p");
      desc.className = "project-item__desc";
      desc.textContent = proj.description;
      card.appendChild(desc);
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
        for (const tag of proj.tags.slice(0, 3)) {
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

      card.appendChild(meta);
    }

    card.addEventListener("mouseenter", () => highlightDiagramPath(nodeId, true));
    card.addEventListener("mouseleave", () => highlightDiagramPath(nodeId, false));

    if (idx % 2 === 0) {
      leftCol.appendChild(card);
    } else {
      rightCol.appendChild(card);
    }
  });

  requestAnimationFrame(() => drawProjectDiagramLines());
}

function highlightDiagramPath(nodeId, active) {
  const svg = document.getElementById("project-diagram-lines");
  if (!svg) return;
  const path = svg.querySelector(`[data-for="${nodeId}"]`);
  if (path) path.classList.toggle("is-active", active);
}

// Build a smooth wavy sine-like SVG path between two points (x1,y1) -> (x2,y2)
function buildWavyPath(x1, y1, x2, y2, waves = 3, amplitude = 9) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  // Unit perpendicular vector for wave crests
  const nx = -dy / dist;
  const ny = dx / dist;

  let d = `M ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  const segs = Math.max(2, waves);
  for (let i = 0; i < segs; i++) {
    const tMid = (i + 0.5) / segs;
    const tEnd = (i + 1) / segs;
    const sign = i % 2 === 0 ? 1 : -1;
    const amp = amplitude * (dist < 60 ? 0.5 : 1);
    const cx = x1 + dx * tMid + nx * amp * sign;
    const cy = y1 + dy * tMid + ny * amp * sign;
    const ex = x1 + dx * tEnd;
    const ey = y1 + dy * tEnd;
    d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }
  return d;
}

export function drawProjectDiagramLines() {
  const diagramEl = document.getElementById("project-diagram");
  const svg = document.getElementById("project-diagram-lines");
  const anchor = document.getElementById("project-avatar-anchor");
  if (!diagramEl || !svg || !anchor || diagramEl.hidden) return;

  const box = diagramEl.getBoundingClientRect();
  if (box.width < 10 || box.height < 10) return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  svg.replaceChildren();

  // Hide radial connectors on stacked mobile layout
  if (window.innerWidth < 760) return;

  const offsetInDiagram = (el) => {
    let left = 0;
    let top = 0;
    let cur = el;
    while (cur && cur !== diagramEl) {
      left += cur.offsetLeft;
      top += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return { left, top, width: el.offsetWidth, height: el.offsetHeight };
  };

  const anchorBox = offsetInDiagram(anchor);
  const hubCenterY = anchorBox.top + anchorBox.height / 2;
  const hubLeftX = anchorBox.left - 3;
  const hubRightX = anchorBox.left + anchorBox.width + 3;

  const nodes = diagramEl.querySelectorAll(".diagram-node");
  nodes.forEach((node) => {
    const r = offsetInDiagram(node);
    const isLeft = node.dataset.side === "left";
    const startX = isLeft ? hubLeftX : hubRightX;
    const startY = hubCenterY;
    const endX = isLeft ? r.left + r.width + 1 : r.left - 1;
    const endY = r.top + r.height / 2;

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", buildWavyPath(startX, startY, endX, endY, 3, 9));
    path.setAttribute("class", "diagram-path");
    path.setAttribute("data-for", node.dataset.nodeId || "");
    svg.appendChild(path);

    // Small glowing anchor dot on the project box edge
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("cx", endX.toFixed(1));
    dot.setAttribute("cy", endY.toFixed(1));
    dot.setAttribute("r", "3");
    dot.setAttribute("class", "diagram-anchor");
    svg.appendChild(dot);
  });
}

// Curated organic scattered slots (% coordinates around center hub) — asymmetric yet balanced & crisp
const SITE_SCATTER_SLOTS = [
  { x: 24, y: 24, dur: 4.8 },
  { x: 78, y: 20, dur: 5.3 },
  { x: 20, y: 68, dur: 4.5 },
  { x: 75, y: 76, dur: 5.1 },
  { x: 15, y: 46, dur: 4.9 },
  { x: 84, y: 48, dur: 4.6 },
  { x: 35, y: 14, dur: 5.4 },
  { x: 65, y: 86, dur: 4.7 },
  { x: 66, y: 13, dur: 5.0 },
  { x: 34, y: 86, dur: 5.2 },
  { x: 12, y: 31, dur: 4.9 },
  { x: 88, y: 64, dur: 5.1 },
];

function renderSites(sites) {
  const domainLink = document.getElementById("sites-main-domain");
  const cloudEl = document.getElementById("sites-cloud");
  const emptyEl = document.getElementById("sites-empty");
  if (!domainLink || !cloudEl) return;

  const fallbackHost =
    window.location.hostname && window.location.hostname !== "127.0.0.1" && window.location.hostname !== "localhost"
      ? window.location.hostname
      : "yourdomain.com";
  const mainDomain = (sites?.main_domain || "").trim() || fallbackHost;
  const mainUrl = isSafeUrl(sites?.main_url, false)
    ? sites.main_url.trim()
    : `https://${mainDomain}`;

  domainLink.replaceChildren();
  domainLink.href = mainUrl;
  domainLink.setAttribute("aria-label", `Visit ${mainDomain}`);
  const domainIcon = document.createElement("span");
  domainIcon.className = "sites-hub__domain-icon";
  domainIcon.appendChild(createIcon("website"));
  domainLink.appendChild(domainIcon);
  const domainText = document.createElement("span");
  domainText.textContent = mainDomain;
  domainLink.appendChild(domainText);

  cloudEl.replaceChildren();
  const subs = Array.isArray(sites?.subdomains)
    ? sites.subdomains.filter((s) => s && s.host && isSafeUrl(s.url, false))
    : [];

  const isEmpty = subs.length === 0;
  if (emptyEl) emptyEl.hidden = !isEmpty;

  subs.forEach((sub, idx) => {
    const slot = SITE_SCATTER_SLOTS[idx % SITE_SCATTER_SLOTS.length];
    const siteId = `site-node-${idx}`;
    const card = document.createElement("a");
    card.className = "site-node";
    card.href = sub.url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    card.dataset.siteId = siteId;
    card.style.setProperty("--slot-x", `${slot.x}%`);
    card.style.setProperty("--slot-y", `${slot.y}%`);
    card.style.setProperty("--site-idx", String(idx));
    card.style.setProperty("--float-dur", `${slot.dur}s`);
    card.style.setProperty("--float-delay", `${(-0.85 * idx).toFixed(2)}s`);

    const top = document.createElement("div");
    top.className = "site-node__top";

    const dot = document.createElement("span");
    dot.className = "site-node__pulse";
    dot.setAttribute("aria-hidden", "true");
    top.appendChild(dot);

    const hostEl = document.createElement("span");
    hostEl.className = "site-node__host";
    const cleanHost = sub.host.trim();
    const firstDot = cleanHost.indexOf(".");
    if (firstDot > 0) {
      const prefix = document.createElement("span");
      prefix.className = "site-node__prefix";
      prefix.textContent = cleanHost.slice(0, firstDot);
      hostEl.appendChild(prefix);
      hostEl.appendChild(document.createTextNode(cleanHost.slice(firstDot)));
    } else {
      hostEl.textContent = cleanHost;
    }
    top.appendChild(hostEl);

    const arrow = document.createElement("span");
    arrow.className = "site-node__arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.appendChild(createIcon("arrowUpRight"));
    top.appendChild(arrow);

    card.appendChild(top);

    if (sub.label && sub.label.trim()) {
      const labelEl = document.createElement("span");
      labelEl.className = "site-node__label";
      labelEl.textContent = sub.label.trim();
      card.appendChild(labelEl);
    }

    card.addEventListener("mouseenter", () => highlightSiteLine(siteId, true));
    card.addEventListener("mouseleave", () => highlightSiteLine(siteId, false));

    cloudEl.appendChild(card);
  });

  requestAnimationFrame(() => drawSitesLines());
}

function highlightSiteLine(siteId, active) {
  const svg = document.getElementById("sites-lines");
  if (!svg) return;
  const path = svg.querySelector(`[data-for="${siteId}"]`);
  if (path) path.classList.toggle("is-active", active);
}

export function drawSitesLines() {
  const stageEl = document.querySelector(".sites-stage");
  const svg = document.getElementById("sites-lines");
  const anchor = document.getElementById("sites-avatar-anchor");
  if (!stageEl || !svg || !anchor) return;

  const box = stageEl.getBoundingClientRect();
  if (box.width < 10 || box.height < 10 || window.innerWidth <= 820) {
    svg.replaceChildren();
    return;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  svg.replaceChildren();

  const nodes = stageEl.querySelectorAll(".site-node");
  if (nodes.length === 0) return;

  const offsetInStage = (el) => {
    let left = 0;
    let top = 0;
    let cur = el;
    while (cur && cur !== stageEl) {
      left += cur.offsetLeft;
      top += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return { left, top, width: el.offsetWidth, height: el.offsetHeight };
  };

  const anchorBox = offsetInStage(anchor);
  const cx = anchorBox.left + anchorBox.width / 2;
  const cy = anchorBox.top + anchorBox.height / 2;

  nodes.forEach((node, idx) => {
    const n = offsetInStage(node);
    // .site-node is visually centered on (n.left, n.top) via transform: translate(-50%, -50%)
    const nx = n.left;
    const ny = n.top;
    const cardLeft = nx - n.width / 2;
    const cardRight = nx + n.width / 2;
    const isLeft = nx < cx;
    const isTop = ny < cy;

    // Anchor cleanly to left/right perimeter of profile photo and inner edge of card
    const startX = isLeft ? anchorBox.left - 3 : anchorBox.left + anchorBox.width + 3;
    const startY = anchorBox.top + anchorBox.height * (isTop ? 0.36 : 0.64);
    const endX = isLeft ? cardRight + 2 : cardLeft - 2;
    const endY = ny;

    // Sleek S-curve connecting profile photo to the exact inner edge of the subdomain card
    const dx = endX - startX;
    const c1x = startX + dx * 0.45;
    const c1y = startY;
    const c2x = startX + dx * 0.55;
    const c2y = endY;
    const d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`;

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", "sites-line-path");
    path.setAttribute("data-for", node.dataset.siteId || "");
    path.style.setProperty("--site-idx", String(idx));
    svg.appendChild(path);

    const len = typeof path.getTotalLength === "function" ? Math.ceil(path.getTotalLength()) : 260;
    path.style.setProperty("--path-len", String(len));

    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("cx", endX.toFixed(1));
    dot.setAttribute("cy", endY.toFixed(1));
    dot.setAttribute("r", "3");
    dot.setAttribute("class", "sites-line-dot");
    dot.style.setProperty("--site-idx", String(idx));
    svg.appendChild(dot);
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

const STATUS_LABELS = {
  online: "Online",
  idle: "Idle",
  busy: "Busy",
  offline: "Offline",
};

function formatRelativeTime(unixSecs) {
  if (!unixSecs) return "just now";
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - unixSecs);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function renderActivityStatus(statusCfg) {
  const cfg = statusCfg || {};
  const state = STATUS_LABELS[cfg.status] ? cfg.status : "online";
  const pill = document.getElementById("activity-status-pill");
  const label = document.getElementById("activity-status-label");
  const badge = document.getElementById("status-card-badge");
  const headlineEl = document.getElementById("activity-headline");
  const idleEl = document.getElementById("activity-idle-text");
  const emptySubEl = document.getElementById("activity-empty-sub");

  if (pill) pill.dataset.status = state;
  if (label) label.textContent = STATUS_LABELS[state];
  if (badge) badge.textContent = state;
  if (headlineEl) headlineEl.textContent = cfg.headline || "Building & shipping";
  const idleCopy = cfg.idle_text || "Nothing playing or running at the moment.";
  if (idleEl) idleEl.textContent = idleCopy;
  if (emptySubEl) emptySubEl.textContent = idleCopy;
}

export function renderActivity(data) {
  if (!data) return;
  renderActivityStatus(data.status);

  const sp = data.spotify || {};
  const events = Array.isArray(data.webhooks) ? data.webhooks : [];
  const hasMusic = Boolean(sp.track);
  const hasWebhooks = events.length > 0;
  const hasAnyActivity = hasMusic || hasWebhooks;

  const emptyEl = document.getElementById("activity-empty");
  const gridEl = document.getElementById("activity-grid");
  const musicCard = document.getElementById("activity-music-card");
  const webhookCard = document.getElementById("activity-webhook-card");

  if (emptyEl) emptyEl.hidden = hasAnyActivity;
  if (gridEl) gridEl.hidden = !hasAnyActivity;
  if (musicCard) musicCard.hidden = !hasMusic;
  if (webhookCard) webhookCard.hidden = !hasWebhooks;

  const badge = document.getElementById("spotify-state-badge");
  const eyebrow = document.getElementById("spotify-eyebrow");
  const coverImg = document.getElementById("spotify-cover");
  const coverFallback = document.getElementById("spotify-cover-fallback");
  const coverWrap = document.getElementById("spotify-cover-wrap");
  const titleEl = document.getElementById("spotify-title");
  const artistEl = document.getElementById("spotify-artist");
  const albumEl = document.getElementById("spotify-album");
  const progressWrap = document.getElementById("spotify-progress-wrap");
  const progressBar = document.getElementById("spotify-progress-bar");
  const linkEl = document.getElementById("spotify-link");

  if (coverWrap) coverWrap.classList.toggle("is-playing", Boolean(sp.is_playing));

  if (sp.track) {
    if (eyebrow) eyebrow.textContent = sp.is_playing ? "Now Playing" : "Recently Played";
    if (badge) badge.textContent = sp.is_playing ? "Live" : "Idle";
    if (titleEl) titleEl.textContent = sp.track.title || "Unknown track";
    if (artistEl) artistEl.textContent = sp.track.artists || "Unknown artist";
    if (albumEl) albumEl.textContent = sp.track.album || "";

    if (coverImg && coverFallback) {
      if (sp.track.cover_url && isSafeUrl(sp.track.cover_url)) {
        coverImg.src = sp.track.cover_url;
        coverImg.hidden = false;
        coverFallback.hidden = true;
      } else {
        coverImg.hidden = true;
        coverFallback.hidden = false;
      }
    }

    if (progressWrap && progressBar) {
      if (sp.is_playing && sp.track.duration_ms > 0 && sp.track.progress_ms != null) {
        const pct = Math.min(100, Math.max(0, (sp.track.progress_ms / sp.track.duration_ms) * 100));
        progressBar.style.width = `${pct.toFixed(1)}%`;
        progressWrap.hidden = false;
      } else {
        progressWrap.hidden = true;
      }
    }

    if (linkEl) {
      if (sp.track.track_url && isSafeUrl(sp.track.track_url)) {
        linkEl.href = sp.track.track_url;
        linkEl.hidden = false;
      } else {
        linkEl.hidden = true;
      }
    }
  } else {
    if (eyebrow) eyebrow.textContent = "Spotify";
    if (badge) badge.textContent = sp.connected ? "Idle" : "Offline";
    if (titleEl) titleEl.textContent = sp.connected ? "Not playing" : "Spotify not connected";
    if (artistEl) {
      artistEl.textContent = sp.connected
        ? "Nothing spinning right now"
        : "Connect Spotify in Setup to show live tracks";
    }
    if (albumEl) albumEl.textContent = "";
    if (coverImg) coverImg.hidden = true;
    if (coverFallback) coverFallback.hidden = false;
    if (progressWrap) progressWrap.hidden = true;
    if (linkEl) linkEl.hidden = true;
  }

  const list = document.getElementById("webhook-feed-list");
  const countBadge = document.getElementById("webhook-count-badge");

  if (countBadge) {
    countBadge.textContent = events.length > 0 ? `${events.length} recent` : "Idle";
  }
  if (!list) return;
  list.replaceChildren();

  if (events.length === 0) {
    const empty = document.createElement("li");
    empty.className = "webhook-feed-empty";
    empty.textContent = "No webhook events yet — idle & listening.";
    list.appendChild(empty);
    return;
  }

  events.forEach((ev) => {
    const li = document.createElement("li");
    li.className = "webhook-feed-item";

    const top = document.createElement("div");
    top.className = "webhook-feed-item__top";

    const src = document.createElement("span");
    src.className = "webhook-feed-item__source";
    src.textContent = ev.source || "webhook";

    const time = document.createElement("span");
    time.className = "webhook-feed-item__time";
    time.textContent = formatRelativeTime(ev.received_at);

    top.appendChild(src);
    top.appendChild(time);
    li.appendChild(top);

    const titleNode = ev.url && isSafeUrl(ev.url) ? document.createElement("a") : document.createElement("div");
    titleNode.className = "webhook-feed-item__title";
    titleNode.textContent = ev.title || "";
    if (titleNode.tagName === "A") {
      titleNode.href = ev.url;
      titleNode.target = "_blank";
      titleNode.rel = "noopener noreferrer";
    }
    li.appendChild(titleNode);

    if (ev.detail) {
      const detail = document.createElement("p");
      detail.className = "webhook-feed-item__detail";
      detail.textContent = ev.detail;
      li.appendChild(detail);
    }

    list.appendChild(li);
  });
}
