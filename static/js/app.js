import { createIcon } from "./icons.js?v=20261201l";
import { initCrown } from "./crown.js?v=20261201j";
import { drawSinsRing, initSinsView } from "./sins.js?v=20261203a";
import { createSignalWall } from "./signals.js?v=20261202a";
import {
  drawProjectDiagramLines,
  drawSitesLines,
  drawStackBranchLines,
  renderActivity,
  renderPortfolio,
  startStackIdleSparks,
  stopStackIdleSparks,
  syncVideoButtons,
} from "./render.js?v=20261202b";
import { createStudio } from "./studio.js?v=20261201l";

let savedConfig = null;
let authStatus = {
  configured: false,
  authenticated: false,
  env_managed: false,
  username: null,
  session_ttl_seconds: 900,
};
let pendingAuthAction = null;

const scrollCueBtn = document.getElementById("scroll-cue");
const scrollCueIcon = document.getElementById("scroll-cue-icon");
const pageViews = Array.from(document.querySelectorAll(".page-view"));
const sectionDots = Array.from(document.querySelectorAll(".section-dot"));

const customizeBtn = document.getElementById("customize-btn");
const customizeIcon = document.getElementById("customize-icon");
const customizeLabel = document.getElementById("customize-label");

const bgVideo = document.getElementById("bg-video");
const videoPlayBtn = document.getElementById("video-play-btn");
const videoMuteBtn = document.getElementById("video-mute-btn");
const videoVolumeSlider = document.getElementById("video-volume-slider");
const volumeControl = document.getElementById("volume-control");

const loginDialog = document.getElementById("login-dialog");
const loginTitle = document.getElementById("login-dialog-title");
const loginDesc = document.getElementById("login-dialog-desc");
const loginForm = document.getElementById("login-form");
const loginUsername = document.getElementById("login-username");
const loginPassword = document.getElementById("login-password");
const loginError = document.getElementById("login-error");
const loginCancelBtn = document.getElementById("login-cancel-btn");
const loginSubmitBtn = document.getElementById("login-submit-btn");
const toastRegion = document.getElementById("toast-region");

if (scrollCueIcon) {
  scrollCueIcon.replaceChildren(createIcon("down"));
}

let activeViewIndex = 0;
let isAnimatingScroll = false;
let wheelLockUntil = 0;

function smoothScrollToY(targetY, duration = 680) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || duration <= 0) {
    window.scrollTo(0, targetY);
    return;
  }

  const startY = window.scrollY;
  const delta = targetY - startY;
  if (Math.abs(delta) < 2) return;

  isAnimatingScroll = true;
  const startTime = performance.now();

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    window.scrollTo(0, startY + delta * easeInOutCubic(progress));
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      isAnimatingScroll = false;
    }
  }

  requestAnimationFrame(step);
}

function goToView(index) {
  const clamped = Math.max(0, Math.min(pageViews.length - 1, index));
  const target = pageViews[clamped];
  if (!target) return;
  activeViewIndex = clamped;
  updateActiveDot(clamped);
  smoothScrollToY(target.offsetTop, 680);
}

function updateActiveDot(index) {
  sectionDots.forEach((dot, i) => {
    const active = i === index;
    dot.classList.toggle("is-active", active);
    if (active) {
      dot.setAttribute("aria-current", "true");
    } else {
      dot.removeAttribute("aria-current");
    }
  });
}

if (scrollCueBtn) {
  scrollCueBtn.addEventListener("click", () => goToView(1));
}

sectionDots.forEach((dot, i) => {
  dot.addEventListener("click", () => goToView(i));
});

// Smooth 1-screen wheel navigation (respecting inner scrollable containers & studio panel)
function canInnerScroll(target, deltaY) {
  let node = target;
  while (node && node !== document.body) {
    if (node.id === "studio-panel" || node.tagName === "DIALOG") return true;
    const style = window.getComputedStyle(node);
    const scrollable = /(auto|scroll)/.test(style.overflowY);
    if (scrollable && node.scrollHeight > node.clientHeight + 2) {
      if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 2) {
        return true;
      }
      if (deltaY < 0 && node.scrollTop > 2) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

window.addEventListener(
  "wheel",
  (e) => {
    if (Math.abs(e.deltaY) < 8 || e.ctrlKey) return;
    if (studio.isOpen() || loginDialog.open) return;
    if (canInnerScroll(e.target, e.deltaY)) return;

    e.preventDefault();
    const now = performance.now();
    if (isAnimatingScroll || now < wheelLockUntil) return;

    const dir = e.deltaY > 0 ? 1 : -1;
    const next = Math.max(0, Math.min(pageViews.length - 1, activeViewIndex + dir));
    if (next !== activeViewIndex) {
      wheelLockUntil = now + 720;
      goToView(next);
    }
  },
  { passive: false }
);

function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = isError ? "toast toast--error" : "toast";
  toast.textContent = message;
  toastRegion.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function triggerBtnPop(el) {
  if (!el) return;
  el.classList.remove("is-popping");
  void el.offsetWidth;
  el.classList.add("is-popping");
  setTimeout(() => el.classList.remove("is-popping"), 320);
}

let lastNonZeroVolume = 0.7;

videoPlayBtn.addEventListener("click", () => {
  if (bgVideo.paused) {
    bgVideo.play().catch(() => {});
  } else {
    bgVideo.pause();
  }
  triggerBtnPop(videoPlayBtn);
  syncVideoButtons(bgVideo, videoPlayBtn, videoMuteBtn);
});

videoMuteBtn.addEventListener("click", () => {
  if (bgVideo.muted || bgVideo.volume === 0) {
    bgVideo.muted = false;
    bgVideo.dataset.userMuted = "false";
    bgVideo.volume = lastNonZeroVolume > 0 ? lastNonZeroVolume : 0.7;
  } else {
    lastNonZeroVolume = bgVideo.volume;
    bgVideo.muted = true;
    bgVideo.dataset.userMuted = "true";
  }
  triggerBtnPop(videoMuteBtn);
  syncVideoButtons(bgVideo, videoPlayBtn, videoMuteBtn);
});

if (videoVolumeSlider) {
  videoVolumeSlider.addEventListener("input", () => {
    const vol = Math.max(0, Math.min(1, Number(videoVolumeSlider.value) / 100));
    bgVideo.volume = vol;
    if (vol > 0) {
      lastNonZeroVolume = vol;
      bgVideo.muted = false;
      bgVideo.dataset.userMuted = "false";
      localStorage.setItem("cmn_video_volume", String(vol));
    } else {
      bgVideo.muted = true;
      bgVideo.dataset.userMuted = "true";
    }
    syncVideoButtons(bgVideo, videoPlayBtn, videoMuteBtn);
  });

  videoVolumeSlider.addEventListener("pointerdown", () => {
    volumeControl?.classList.add("is-adjusting");
  });
  const endAdjust = () => volumeControl?.classList.remove("is-adjusting");
  videoVolumeSlider.addEventListener("pointerup", endAdjust);
  videoVolumeSlider.addEventListener("pointercancel", endAdjust);
}

function syncCustomizeButton() {
  const locked = !authStatus.authenticated;
  customizeIcon.replaceChildren(createIcon(locked ? "lock" : "sliders"));
  customizeLabel.textContent = "Setup";
  signalWall?.render();
}

const signalWall = createSignalWall({
  showToast,
  isAuthenticated: () => authStatus.authenticated,
});

function openLoginDialog(onSuccess) {
  pendingAuthAction = onSuccess || null;
  loginUsername.value = "";
  loginPassword.value = "";
  loginError.hidden = true;
  loginError.textContent = "";

  if (authStatus.configured) {
    loginTitle.textContent = "Setup Login";
    loginDesc.textContent = "Sign in to open Setup. Session token expires in 15 minutes.";
    loginSubmitBtn.textContent = "Login";
  } else {
    loginTitle.textContent = "Create Setup Login";
    loginDesc.textContent = "Set your owner username and password. Session token expires in 15 minutes.";
    loginSubmitBtn.textContent = "Create & Login";
  }

  loginDialog.showModal();
  loginUsername.focus();
}

loginCancelBtn.addEventListener("click", () => {
  pendingAuthAction = null;
  loginDialog.close();
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.hidden = true;
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: loginUsername.value,
        password: loginPassword.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      loginError.textContent = data.error || "Invalid username or password";
      loginError.hidden = false;
      loginPassword.select();
      return;
    }
    authStatus = {
      ...authStatus,
      configured: true,
      authenticated: true,
      username: loginUsername.value.trim(),
      session_ttl_seconds: data.expires_in_seconds || 900,
    };
    syncCustomizeButton();
    studio.syncLockButton();
    loginDialog.close();
    const next = pendingAuthAction;
    pendingAuthAction = null;
    if (next) next();
  } catch {
    loginError.textContent = "Network error while logging in";
    loginError.hidden = false;
  }
});

const studio = createStudio({
  getSavedConfig: () => savedConfig,
  getAuthStatus: () => authStatus,
  onConfigSaved: (next) => {
    savedConfig = next;
    renderPortfolio(savedConfig);
  },
  onPreview: (draft) => renderPortfolio(draft),
  onAuthChanged: (nextAuth) => {
    authStatus = nextAuth;
    syncCustomizeButton();
  },
  showToast,
  openLoginDialog,
});

function openStudioFlow(triggerEl) {
  if (!authStatus.authenticated) {
    openLoginDialog(() => studio.open(triggerEl));
  } else {
    studio.open(triggerEl);
  }
}

customizeBtn.addEventListener("click", () => {
  if (studio.isOpen()) {
    studio.close();
  } else {
    openStudioFlow(customizeBtn);
  }
});

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "e") {
    e.preventDefault();
    if (studio.isOpen()) {
      studio.close();
    } else {
      openStudioFlow(customizeBtn);
    }
    return;
  }

  if (e.key === "Escape" && studio.isOpen()) {
    studio.close();
  }
});

// Reveal Tech Stack & Projects sections smoothly when scrolled into view
function setupScrollReveal() {
  const sections = document.querySelectorAll(".reveal-section");
  if (sections.length === 0) return;

  if (typeof IntersectionObserver === "undefined") {
    sections.forEach((sec) => sec.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.14 }
  );

  sections.forEach((sec) => observer.observe(sec));
}

// Trigger footer entrance animation once when footer becomes visible (threshold 0.4)
function setupFooterObserver() {
  const footer = document.getElementById("site-footer");
  if (!footer) return;

  if (typeof IntersectionObserver === "undefined") {
    footer.classList.add("in");
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          footer.classList.add("in");
          observer.unobserve(footer);
          break;
        }
      }
    },
    { threshold: 0.4 }
  );

  observer.observe(footer);
}

async function refreshActivity() {
  try {
    const res = await fetch("/api/activity");
    if (res.ok) {
      renderActivity(await res.json());
    }
  } catch {
    // Non-fatal: keep last known activity state
  }
}

async function init() {
  try {
    const [portfolioRes, authRes] = await Promise.all([
      fetch("/api/portfolio"),
      fetch("/api/auth/status"),
    ]);

    if (portfolioRes.ok) {
      savedConfig = await portfolioRes.json();
      renderPortfolio(savedConfig);
    } else {
      showToast("Failed to load portfolio data", true);
    }

    if (authRes.ok) {
      authStatus = await authRes.json();
      syncCustomizeButton();
    }

    await refreshActivity();

    if (window.location.hash === "#view-activity") {
      const idx = pageViews.findIndex((el) => el.id === "view-activity");
      if (idx !== -1) goToView(idx);
    }

    setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshActivity();
      }
    }, 20000);
  } catch {
    showToast("Unable to connect to server", true);
  }
}

// Track active full-screen view (1..3) for the right-side pagination dots
function setupViewPagination() {
  if (pageViews.length === 0 || sectionDots.length === 0) return;

  if (typeof IntersectionObserver === "undefined") {
    updateActiveDot(0);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (isAnimatingScroll) return;
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const idx = pageViews.indexOf(entry.target);
          if (idx !== -1) {
            activeViewIndex = idx;
            updateActiveDot(idx);
          }
        }
      }
    },
    { threshold: 0.55 }
  );

  pageViews.forEach((v) => observer.observe(v));
}

// Smoothly glide the profile avatar from View 1 (Hero) down to View 2 (Stack) while scrolling
const heroAvatarEl = document.getElementById("avatar-frame");
const heroProfileEl = document.getElementById("hero-profile");
const stackAvatarEl = document.getElementById("stack-avatar-anchor");
const projectAvatarEl = document.getElementById("project-avatar-anchor");
const sitesAvatarEl = document.getElementById("sites-avatar-anchor");
const flyingAvatarEl = document.getElementById("flying-avatar");
let avatarRaf = 0;
let stackRevealState = "hidden"; // "hidden" | "ready"
let stackIdleTimer = 0;
let projectsRevealState = "hidden"; // "hidden" | "ready"
let projectsIdleTimer = 0;
let sitesRevealState = "hidden"; // "hidden" | "ready"
let sitesIdleTimer = 0;

function resetStackReveal(stackSection) {
  if (stackRevealState === "hidden") return;
  stackRevealState = "hidden";
  clearTimeout(stackIdleTimer);
  stopStackIdleSparks();
  if (stackSection) {
    stackSection.classList.remove("is-stack-ready", "is-stack-idle");
  }
}

function triggerStackReveal(stackSection) {
  if (!stackSection || stackRevealState === "ready") return;
  stackRevealState = "ready";
  stackSection.classList.add("is-stack-ready");
  // Launch smooth idle spark glide only AFTER lines finish stretching to cards
  clearTimeout(stackIdleTimer);
  stackIdleTimer = setTimeout(() => {
    if (stackRevealState !== "ready") return;
    stackSection.classList.add("is-stack-idle");
    startStackIdleSparks();
  }, 1250);
}

function resetProjectsReveal(projectsSection) {
  if (projectsRevealState === "hidden") return;
  projectsRevealState = "hidden";
  clearTimeout(projectsIdleTimer);
  if (projectsSection) {
    projectsSection.classList.remove("is-projects-ready", "is-projects-idle");
  }
}

function triggerProjectsReveal(projectsSection) {
  if (!projectsSection || projectsRevealState === "ready") return;
  projectsRevealState = "ready";
  projectsSection.classList.add("is-projects-ready");
  clearTimeout(projectsIdleTimer);
  projectsIdleTimer = setTimeout(() => {
    if (projectsRevealState !== "ready") return;
    projectsSection.classList.add("is-projects-idle");
  }, 900);
}

function resetSitesReveal(sitesSection) {
  if (sitesRevealState === "hidden") return;
  sitesRevealState = "hidden";
  clearTimeout(sitesIdleTimer);
  const sitesStack = document.getElementById("sites-stack");
  if (sitesStack) sitesStack.classList.remove("in", "dim");
  if (sitesSection) {
    sitesSection.classList.remove("is-sites-ready", "is-sites-idle");
  }
}

function triggerSitesReveal(sitesSection) {
  if (!sitesSection || sitesRevealState === "ready") return;
  sitesRevealState = "ready";
  sitesSection.classList.add("is-sites-ready");
  const sitesStack = document.getElementById("sites-stack");
  if (sitesStack) sitesStack.classList.add("in");
  clearTimeout(sitesIdleTimer);
  sitesIdleTimer = setTimeout(() => {
    if (sitesRevealState !== "ready") return;
    sitesSection.classList.add("is-sites-idle");
  }, 950);
}

function flyAvatarBetween(fromEl, toEl, fromScrollY, toScrollY, y, progress) {
  const fromRect = fromEl.getBoundingClientRect();
  const toRect = toEl.getBoundingClientRect();
  const startLeft = fromRect.left;
  const startTop = fromRect.top + (y - fromScrollY);
  const endLeft = toRect.left;
  const endTop = toRect.top + (y - toScrollY);

  const ease =
    progress < 0.5
      ? 2 * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 2) / 2;
  const curLeft = startLeft + (endLeft - startLeft) * ease;
  const curTop = startTop + (endTop - startTop) * ease;
  const curW = fromRect.width + (toRect.width - fromRect.width) * ease;
  const curH = fromRect.height + (toRect.height - fromRect.height) * ease;

  heroAvatarEl.style.opacity = "0";
  stackAvatarEl.style.opacity = "0";
  if (projectAvatarEl) projectAvatarEl.style.opacity = "0";
  if (sitesAvatarEl) sitesAvatarEl.style.opacity = "0";

  flyingAvatarEl.hidden = false;
  flyingAvatarEl.style.width = `${curW.toFixed(1)}px`;
  flyingAvatarEl.style.height = `${curH.toFixed(1)}px`;
  flyingAvatarEl.style.transform = `translate3d(${curLeft.toFixed(1)}px, ${curTop.toFixed(1)}px, 0)`;
}

function syncFlyingAvatar() {
  if (!heroAvatarEl || !stackAvatarEl || !flyingAvatarEl) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const viewStack = document.getElementById("view-stack");
  const viewProjects = document.getElementById("view-projects");
  const viewSites = document.getElementById("view-sites");
  const viewActivity = document.getElementById("view-activity");
  const stackSection = document.getElementById("stack-section");
  const projectsSection = document.getElementById("projects-section");
  const sitesSection = document.getElementById("sites-section");

  if (reducedMotion || !viewStack) {
    flyingAvatarEl.hidden = true;
    heroAvatarEl.style.opacity = "";
    stackAvatarEl.style.opacity = "";
    if (projectAvatarEl) projectAvatarEl.style.opacity = "";
    if (sitesAvatarEl) sitesAvatarEl.style.opacity = "";
    if (heroProfileEl) heroProfileEl.classList.add("is-hero-active");
    if (stackSection) stackSection.classList.add("is-stack-ready");
    if (projectsSection) projectsSection.classList.add("is-projects-ready");
    if (sitesSection) sitesSection.classList.add("is-sites-ready");
    const sitesStack = document.getElementById("sites-stack");
    if (sitesStack) sitesStack.classList.add("in");
    const sinsStage = document.getElementById("sins-stage");
    if (sinsStage) sinsStage.classList.add("in");
    const signalShell = document.querySelector(".signal-shell");
    if (signalShell) signalShell.classList.add("in");
    return;
  }

  const stackTop = viewStack.offsetTop;
  if (stackTop <= 0) return;
  const projTop = viewProjects ? viewProjects.offsetTop : stackTop * 2;
  const sitesTop = viewSites ? viewSites.offsetTop : projTop + stackTop;
  const seg2Span = Math.max(1, projTop - stackTop);
  const seg3Span = Math.max(1, sitesTop - projTop);

  const y = window.scrollY;
  const t1 = y / stackTop;
  const t2 = (y - stackTop) / seg2Span;
  const t3 = (y - projTop) / seg3Span;

  // View 5 (7 Deadly Sins test view) entrance/exit choreography
  const viewSins = document.getElementById("view-sins");
  const sinsStage = document.getElementById("sins-stage");
  if (viewSins && sinsStage) {
    const sinsTop = viewSins.offsetTop;
    const vh = window.innerHeight || 800;
    const inSins = y >= sinsTop - vh * 0.2 && y <= sinsTop + vh * 0.45;
    sinsStage.classList.toggle("in", inSins);
  }

  // View 6 (Signal Wall) entrance/exit choreography
  const viewSignals = document.getElementById("view-signals");
  const signalShell = document.querySelector(".signal-shell");
  if (viewSignals && signalShell) {
    const sigTop = viewSignals.offsetTop;
    const vh = window.innerHeight || 800;
    const inSignals = y >= sigTop - vh * 0.2 && y <= sigTop + vh * 0.45;
    signalShell.classList.toggle("in", inSignals);
  }

  // View 1 (Hero) text entrance/exit
  if (heroProfileEl) {
    heroProfileEl.classList.toggle("is-hero-active", t1 <= 0.22);
  }

  // Resting on View 1 (Hero)
  if (t1 <= 0.015) {
    flyingAvatarEl.hidden = true;
    heroAvatarEl.style.opacity = "";
    stackAvatarEl.style.opacity = "0";
    if (projectAvatarEl) projectAvatarEl.style.opacity = "0";
    if (sitesAvatarEl) sitesAvatarEl.style.opacity = "0";
    resetStackReveal(stackSection);
    resetProjectsReveal(projectsSection);
    resetSitesReveal(sitesSection);
    return;
  }

  // Segment 1: flying between View 1 (Hero) <-> View 2 (Stack)
  if (t1 < 0.985) {
    if (t1 < 0.78) resetStackReveal(stackSection);
    resetProjectsReveal(projectsSection);
    resetSitesReveal(sitesSection);
    flyAvatarBetween(heroAvatarEl, stackAvatarEl, 0, stackTop, y, t1);
    return;
  }

  // Resting on View 2 (Stack)
  if (!projectAvatarEl || t2 <= 0.015) {
    flyingAvatarEl.hidden = true;
    heroAvatarEl.style.opacity = "0";
    stackAvatarEl.style.opacity = "1";
    if (projectAvatarEl) projectAvatarEl.style.opacity = "0";
    if (sitesAvatarEl) sitesAvatarEl.style.opacity = "0";
    triggerStackReveal(stackSection);
    resetProjectsReveal(projectsSection);
    resetSitesReveal(sitesSection);
    return;
  }

  // Segment 2: flying between View 2 (Stack) <-> View 3 (Projects)
  if (t2 < 0.985) {
    if (t2 > 0.12) resetStackReveal(stackSection);
    if (t2 < 0.8) resetProjectsReveal(projectsSection);
    resetSitesReveal(sitesSection);
    flyAvatarBetween(stackAvatarEl, projectAvatarEl, stackTop, projTop, y, t2);
    return;
  }

  // Resting on View 3 (Projects)
  if (!sitesAvatarEl || t3 <= 0.015) {
    flyingAvatarEl.hidden = true;
    heroAvatarEl.style.opacity = "0";
    stackAvatarEl.style.opacity = "0";
    projectAvatarEl.style.opacity = "1";
    if (sitesAvatarEl) sitesAvatarEl.style.opacity = "0";
    resetStackReveal(stackSection);
    triggerProjectsReveal(projectsSection);
    resetSitesReveal(sitesSection);
    return;
  }

  // Segment 3: flying between View 3 (Projects) <-> View 4 (Websites)
  if (t3 < 0.985) {
    resetStackReveal(stackSection);
    if (t3 > 0.12) resetProjectsReveal(projectsSection);
    if (t3 < 0.8) resetSitesReveal(sitesSection);
    flyAvatarBetween(projectAvatarEl, sitesAvatarEl, projTop, sitesTop, y, t3);
    return;
  }

  // Resting on View 4 (Websites) or scrolling past it to View 5 (7 Sins) / View 6 (Activity)
  flyingAvatarEl.hidden = true;
  heroAvatarEl.style.opacity = "0";
  stackAvatarEl.style.opacity = "0";
  projectAvatarEl.style.opacity = "0";
  const nextAfterSites = viewSins || viewActivity;
  const pastSites = nextAfterSites && y > sitesTop + (nextAfterSites.offsetTop - sitesTop) * 0.35;
  sitesAvatarEl.style.opacity = pastSites ? "0" : "1";
  resetStackReveal(stackSection);
  resetProjectsReveal(projectsSection);
  if (pastSites) {
    resetSitesReveal(sitesSection);
  } else {
    triggerSitesReveal(sitesSection);
  }
}

window.addEventListener(
  "scroll",
  () => {
    cancelAnimationFrame(avatarRaf);
    avatarRaf = requestAnimationFrame(syncFlyingAvatar);
  },
  { passive: true }
);

let resizeRaf = 0;
window.addEventListener("resize", () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    drawStackBranchLines();
    if (stackRevealState === "ready") startStackIdleSparks();
    drawProjectDiagramLines();
    drawSitesLines();
    drawSinsRing();
    syncFlyingAvatar();
  });
});

setupScrollReveal();
setupViewPagination();
setupFooterObserver();
initCrown();
initSinsView();
signalWall.load();
init().then(() => {
  requestAnimationFrame(() => {
    drawStackBranchLines();
    drawSitesLines();
    drawSinsRing();
    syncFlyingAvatar();
  });
});
