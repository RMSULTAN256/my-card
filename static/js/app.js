import { createIcon } from "./icons.js";
import { renderPortfolio, syncVideoButtons } from "./render.js";
import { createStudio } from "./studio.js";

let savedConfig = null;
let authStatus = {
  configured: false,
  authenticated: false,
  env_managed: false,
  username: null,
  session_ttl_seconds: 900,
};
let pendingAuthAction = null;

const projectHanger = document.getElementById("project-hanger");
const drawer = document.getElementById("project-drawer");
const drawerToggle = document.getElementById("drawer-toggle");
const drawerCloseBtn = document.getElementById("drawer-close-btn");
const drawerChevron = document.getElementById("drawer-chevron");

const customizeBtn = document.getElementById("customize-btn");
const customizeIcon = document.getElementById("customize-icon");
const customizeLabel = document.getElementById("customize-label");

const bgVideo = document.getElementById("bg-video");
const videoPlayBtn = document.getElementById("video-play-btn");
const videoMuteBtn = document.getElementById("video-mute-btn");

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

drawerChevron.replaceChildren(createIcon("chevronRight"));
drawerCloseBtn.replaceChildren(createIcon("close"));

function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = isError ? "toast toast--error" : "toast";
  toast.textContent = message;
  toastRegion.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

let bounceTimer = null;

function setDrawerOpen(open, moveFocus = false, forceBounce = false) {
  const wasOpen = projectHanger.classList.contains("drawer-open");
  projectHanger.classList.toggle("drawer-open", open);
  projectHanger.classList.toggle("is-closing", !open);
  drawerToggle.setAttribute("aria-expanded", open ? "true" : "false");
  drawer.setAttribute("aria-hidden", open ? "false" : "true");

  // Trigger physical spring bounce on open, close, or drag release
  if (wasOpen !== open || forceBounce) {
    clearTimeout(bounceTimer);
    projectHanger.classList.remove("bounce-open", "bounce-close");
    void projectHanger.offsetWidth; // restart keyframe cleanly
    projectHanger.classList.add(open ? "bounce-open" : "bounce-close");
    bounceTimer = setTimeout(() => {
      projectHanger.classList.remove("bounce-open", "bounce-close", "is-closing");
    }, 720);
  }

  if (moveFocus) {
    if (open) {
      drawerCloseBtn.focus();
    } else {
      drawerToggle.focus();
    }
  }
}

// Real 1:1 pull-down drag interaction: pulling the hanging tag physically pulls the drawer out from top
const drawerInner = drawer.querySelector(".project-drawer__inner");
let dragState = null;
let suppressNextClick = false;

drawerToggle.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  const wasOpen = projectHanger.classList.contains("drawer-open");
  const openHeight = drawerInner?.getBoundingClientRect().height || 440;
  dragState = {
    startY: e.clientY,
    wasOpen,
    openHeight,
    startHeight: wasOpen ? openHeight : 0,
    currentHeight: wasOpen ? openHeight : 0,
    didDrag: false,
  };
  drawerToggle.setPointerCapture(e.pointerId);
});

drawerToggle.addEventListener("pointermove", (e) => {
  if (!dragState) return;
  const dy = e.clientY - dragState.startY;
  if (!dragState.didDrag && Math.abs(dy) > 5) {
    dragState.didDrag = true;
    projectHanger.classList.add("is-pulling");
  }
  if (!dragState.didDrag) return;

  const raw = dragState.startHeight + dy;
  const overscroll = raw > dragState.openHeight
    ? dragState.openHeight + (raw - dragState.openHeight) * 0.22
    : raw;
  const clamped = Math.max(0, Math.min(dragState.openHeight + 24, overscroll));
  dragState.currentHeight = clamped;

  const progress = Math.max(0, Math.min(1, clamped / dragState.openHeight));
  projectHanger.style.setProperty("--drawer-height", `${clamped}px`);
  projectHanger.style.setProperty("--drawer-progress", progress.toFixed(3));
});

function finishPull(e) {
  if (!dragState) return;
  const { didDrag, wasOpen, startY, openHeight, currentHeight } = dragState;
  const dy = e ? e.clientY - startY : 0;

  projectHanger.classList.remove("is-pulling");
  projectHanger.style.removeProperty("--drawer-height");
  projectHanger.style.removeProperty("--drawer-progress");
  dragState = null;

  if (e && drawerToggle.hasPointerCapture(e.pointerId)) {
    drawerToggle.releasePointerCapture(e.pointerId);
  }

  if (didDrag) {
    suppressNextClick = true;
    const shouldOpen = wasOpen
      ? !(dy <= -45 || currentHeight < openHeight * 0.75)
      : dy >= 45 || currentHeight > openHeight * 0.22;
    setDrawerOpen(shouldOpen, false, true);
  }
}

drawerToggle.addEventListener("pointerup", finishPull);
drawerToggle.addEventListener("pointercancel", finishPull);

drawerToggle.addEventListener("click", (e) => {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }
  const isOpen = projectHanger.classList.contains("drawer-open");
  const fromKeyboard = e.detail === 0;
  setDrawerOpen(!isOpen, fromKeyboard);
});

drawerCloseBtn.addEventListener("click", (e) => setDrawerOpen(false, e.detail === 0));

// Close projects menu when clicking outside on the stage
document.addEventListener("click", (e) => {
  if (
    projectHanger.classList.contains("drawer-open") &&
    !projectHanger.contains(e.target) &&
    !document.getElementById("studio-panel").contains(e.target)
  ) {
    setDrawerOpen(false);
  }
});

videoPlayBtn.addEventListener("click", () => {
  if (bgVideo.paused) {
    bgVideo.play().catch(() => {});
  } else {
    bgVideo.pause();
  }
  syncVideoButtons(bgVideo, videoPlayBtn, videoMuteBtn);
});

videoMuteBtn.addEventListener("click", () => {
  bgVideo.muted = !bgVideo.muted;
  syncVideoButtons(bgVideo, videoPlayBtn, videoMuteBtn);
});

function syncCustomizeButton() {
  const locked = !authStatus.authenticated;
  customizeIcon.replaceChildren(createIcon(locked ? "lock" : "sliders"));
  customizeLabel.textContent = "Setup";
}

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

  if (e.key === "Escape") {
    if (studio.isOpen()) {
      studio.close();
    } else if (projectHanger.classList.contains("drawer-open")) {
      setDrawerOpen(false, true);
    }
  }
});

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
  } catch {
    showToast("Unable to connect to server", true);
  }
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

setupFooterObserver();
init();
