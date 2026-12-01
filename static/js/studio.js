import { createIcon, createTechIcon, PLATFORM_OPTIONS, TECH_ICON_OPTIONS } from "./icons.js?v=20261130u";
import { GOOGLE_FONT_PRESETS, deriveFontName } from "./fonts.js?v=20261130u";

const THEME_PRESETS = [
  {
    name: "Terminal Amber",
    swatch: ["#14151a", "#f0a44b"],
    values: {
      card_style: "terminal",
      background_color: "#0b0c10",
      background_overlay: 0.48,
      card_bg: "#15161c",
      card_opacity: 0.9,
      card_blur: 16,
      card_radius: 14,
      text_color: "#eef0f4",
      accent_color: "#f0a44b",
      display_font: "JetBrains Mono",
      body_font: "JetBrains Mono",
    },
  },
  {
    name: "Obsidian Amber",
    swatch: ["#0f1012", "#e0a458"],
    values: {
      card_style: "minimal",
      background_color: "#0f1012",
      background_overlay: 0.45,
      card_bg: "#16171a",
      card_opacity: 0.82,
      card_blur: 18,
      card_radius: 16,
      text_color: "#f4f2ee",
      accent_color: "#e0a458",
    },
  },
  {
    name: "Walnut Cabinet",
    swatch: ["#1b1512", "#d4a359"],
    values: {
      card_style: "cabinet",
      background_color: "#120e0c",
      background_overlay: 0.45,
      card_bg: "#1f1814",
      card_opacity: 0.88,
      card_blur: 14,
      card_radius: 10,
      text_color: "#f5efe6",
      accent_color: "#d4a359",
      display_font: "Instrument Serif",
      body_font: "Plus Jakarta Sans",
    },
  },
  {
    name: "Artisan Cafe",
    swatch: ["#241b16", "#d89b5b"],
    values: {
      card_style: "cafe",
      background_color: "#17110e",
      background_overlay: 0.42,
      card_bg: "#231a15",
      card_opacity: 0.88,
      card_blur: 14,
      card_radius: 14,
      text_color: "#f6efe4",
      accent_color: "#d89b5b",
      display_font: "Fraunces",
      body_font: "DM Sans",
    },
  },
  {
    name: "Paper Ink",
    swatch: ["#eae5dc", "#b64926"],
    values: {
      card_style: "minimal",
      background_color: "#eae5dc",
      background_overlay: 0.12,
      card_bg: "#faf8f4",
      card_opacity: 0.9,
      card_blur: 16,
      card_radius: 14,
      text_color: "#1b1917",
      accent_color: "#b64926",
    },
  },
  {
    name: "Cafe Cream",
    swatch: ["#ede3d5", "#8f4d28"],
    values: {
      card_style: "cafe",
      background_color: "#e6d8c5",
      background_overlay: 0.1,
      card_bg: "#f7f1e7",
      card_opacity: 0.92,
      card_blur: 14,
      card_radius: 14,
      text_color: "#2b2019",
      accent_color: "#8f4d28",
      display_font: "Fraunces",
      body_font: "DM Sans",
    },
  },
  {
    name: "Slate Sage",
    swatch: ["#141b1a", "#7bb399"],
    values: {
      card_style: "minimal",
      background_color: "#141b1a",
      background_overlay: 0.42,
      card_bg: "#1b2422",
      card_opacity: 0.8,
      card_blur: 20,
      card_radius: 18,
      text_color: "#eef3f0",
      accent_color: "#7bb399",
    },
  },
];

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function makeId(prefix) {
  if (crypto?.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function collectUploadUrls(cfg) {
  const urls = new Set();
  if (!cfg) return urls;
  const add = (u) => {
    if (typeof u === "string" && u.startsWith("/uploads/")) urls.add(u);
  };
  add(cfg.profile?.avatar_url);
  add(cfg.theme?.background_video_url);
  for (const p of cfg.projects || []) add(p.thumbnail_url);
  for (const f of cfg.theme?.custom_fonts || []) add(f.url);
  return urls;
}

export function createStudio({
  getSavedConfig,
  getAuthStatus,
  onConfigSaved,
  onPreview,
  onAuthChanged,
  showToast,
  openLoginDialog,
}) {
  const panel = document.getElementById("studio-panel");
  const closeBtn = document.getElementById("studio-close-btn");
  const lockBtn = document.getElementById("studio-lock-btn");
  const discardBtn = document.getElementById("studio-discard-btn");
  const saveBtn = document.getElementById("studio-save-btn");
  const dirtyEl = document.getElementById("studio-dirty-indicator");

  const tabBtns = Array.from(panel.querySelectorAll(".studio-tab"));
  const sections = {
    profile: document.getElementById("tab-profile"),
    links: document.getElementById("tab-links"),
    projects: document.getElementById("tab-projects"),
    theme: document.getElementById("tab-theme"),
    fonts: document.getElementById("tab-fonts"),
  };

  let activeTab = "profile";
  let draft = null;
  let dirty = false;
  let returnFocusEl = null;

  closeBtn.replaceChildren(createIcon("close"));

  function updateDirtyUI() {
    dirtyEl.textContent = dirty ? "Unsaved changes" : "All changes saved";
    dirtyEl.classList.toggle("is-dirty", dirty);
    discardBtn.disabled = !dirty;
  }

  function markDirty() {
    dirty = true;
    updateDirtyUI();
    onPreview(draft);
  }

  function switchTab(tabName) {
    activeTab = tabName;
    for (const btn of tabBtns) {
      const selected = btn.dataset.tab === tabName;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
    }
    for (const [key, sec] of Object.entries(sections)) {
      sec.hidden = key !== tabName;
    }
  }

  for (const btn of tabBtns) {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  }

  function open(triggerEl) {
    returnFocusEl = triggerEl || null;
    draft = clone(getSavedConfig());
    dirty = false;
    updateDirtyUI();
    renderAllTabs();
    syncLockButton();
    panel.hidden = false;
    switchTab(activeTab);
    closeBtn.focus();
  }

  function close() {
    if (dirty) {
      draft = clone(getSavedConfig());
      dirty = false;
      onPreview(draft);
    }
    panel.hidden = true;
    if (returnFocusEl && typeof returnFocusEl.focus === "function") {
      returnFocusEl.focus();
    }
  }

  function isOpen() {
    return !panel.hidden;
  }

  function syncLockButton() {
    const auth = getAuthStatus();
    lockBtn.hidden = !auth.authenticated;
  }

  closeBtn.addEventListener("click", close);

  discardBtn.addEventListener("click", () => {
    draft = clone(getSavedConfig());
    dirty = false;
    updateDirtyUI();
    renderAllTabs();
    onPreview(draft);
    showToast("Changes discarded");
  });

  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = true;
    try {
      const previous = getSavedConfig();
      const res = await fetch("/api/portfolio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (res.status === 401) {
        onAuthChanged({ ...getAuthStatus(), authenticated: false });
        openLoginDialog(() => saveBtn.click());
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save portfolio", true);
        return;
      }

      // Remove any previously saved uploaded files that are no longer referenced
      const oldUploads = collectUploadUrls(previous);
      const newUploads = collectUploadUrls(data);
      for (const oldUrl of oldUploads) {
        if (!newUploads.has(oldUrl)) {
          const filename = oldUrl.replace("/uploads/", "");
          fetch(`/api/uploads/${encodeURIComponent(filename)}`, {
            method: "DELETE",
          }).catch(() => {});
        }
      }

      onConfigSaved(data);
      draft = clone(data);
      dirty = false;
      updateDirtyUI();
      showToast("Portfolio saved");
    } catch {
      showToast("Network error while saving", true);
    } finally {
      saveBtn.disabled = false;
    }
  });

  lockBtn.addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    onAuthChanged({ ...getAuthStatus(), authenticated: false });
    close();
    showToast("Logged out");
  });

  async function uploadAsset(kind, file, onProgress) {
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append("kind", kind);
      form.append("file", file);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/upload");
      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });
      xhr.addEventListener("load", () => {
        if (xhr.status === 401) {
          onAuthChanged({ ...getAuthStatus(), authenticated: false });
          reject(new Error("Owner PIN unlock required"));
          return;
        }
        try {
          const data = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(data);
          } else {
            reject(new Error(data.error || "Upload failed"));
          }
        } catch {
          reject(new Error("Upload failed"));
        }
      });
      xhr.addEventListener("error", () => reject(new Error("Network upload error")));
      xhr.send(form);
    });
  }

  async function deleteUnusedDraftUpload(url) {
    if (!url || !url.startsWith("/uploads/")) return;
    const savedUrls = collectUploadUrls(getSavedConfig());
    if (savedUrls.has(url)) return;
    const filename = url.replace("/uploads/", "");
    await fetch(`/api/uploads/${encodeURIComponent(filename)}`, {
      method: "DELETE",
    }).catch(() => {});
  }

  function renderAllTabs() {
    renderProfileTab();
    renderLinksTab();
    renderProjectsTab();
    renderThemeTab();
    renderFontsPinTab();
  }

  function renderProfileTab() {
    const sec = sections.profile;
    sec.replaceChildren();

    const identityGroup = el("div", "studio-group");
    identityGroup.appendChild(groupTitle("Identity"));
    identityGroup.appendChild(
      textField("Display Name", draft.profile.name, { maxLength: 80 }, (v) => {
        draft.profile.name = v;
        markDirty();
      })
    );
    identityGroup.appendChild(
      textField("Role / Tagline", draft.profile.tagline, { maxLength: 120 }, (v) => {
        draft.profile.tagline = v;
        markDirty();
      })
    );
    identityGroup.appendChild(
      textField("Location / Availability", draft.profile.location, { maxLength: 100 }, (v) => {
        draft.profile.location = v;
        markDirty();
      })
    );
    identityGroup.appendChild(
      textareaField("Short Bio", draft.profile.bio, { maxLength: 400 }, (v) => {
        draft.profile.bio = v;
        markDirty();
      })
    );
    sec.appendChild(identityGroup);

    const avatarGroup = el("div", "studio-group");
    avatarGroup.appendChild(groupTitle("Profile Photo"));
    avatarGroup.appendChild(
      createUploadBox({
        accept: "image/png,image/jpeg,image/webp,image/gif",
        buttonLabel: draft.profile.avatar_url ? "Replace Photo" : "Upload Photo",
        hint: "PNG, JPG, WebP, or GIF up to 5 MB.",
        hasValue: Boolean(draft.profile.avatar_url),
        onUpload: async (file, setProgress) => {
          const prev = draft.profile.avatar_url;
          const res = await uploadAsset("avatar", file, setProgress);
          await deleteUnusedDraftUpload(prev);
          draft.profile.avatar_url = res.url;
          markDirty();
          renderProfileTab();
          showToast("Profile photo uploaded");
        },
        onClear: async () => {
          const prev = draft.profile.avatar_url;
          draft.profile.avatar_url = null;
          await deleteUnusedDraftUpload(prev);
          markDirty();
          renderProfileTab();
        },
      })
    );
    sec.appendChild(avatarGroup);

    draft.activity = draft.activity || {
      status: "online",
      headline: "Building & shipping",
      idle_text: "Away from keyboard — probably reading or AFK.",
    };

    const activityGroup = el("div", "studio-group");
    activityGroup.appendChild(groupTitle("Activity & Integrations"));
    activityGroup.appendChild(
      selectField(
        "Status",
        draft.activity.status || "online",
        [
          { value: "online", label: "Online" },
          { value: "idle", label: "Idle" },
          { value: "busy", label: "Busy" },
          { value: "offline", label: "Offline" },
        ],
        (v) => {
          draft.activity.status = v;
          markDirty();
        }
      )
    );
    activityGroup.appendChild(
      textField("Activity Headline", draft.activity.headline || "", { maxLength: 100 }, (v) => {
        draft.activity.headline = v;
        markDirty();
      })
    );
    activityGroup.appendChild(
      textField("Idle Message", draft.activity.idle_text || "", { maxLength: 200 }, (v) => {
        draft.activity.idle_text = v;
        markDirty();
      })
    );

    const integrationBox = el("div", "studio-field");
    const statusLine = el("p", "studio-hint");
    statusLine.textContent = "Loading Spotify & Webhook status…";
    integrationBox.appendChild(statusLine);

    const actionRow = el("div", "studio-inline-actions");
    const spotifyBtn = el("a", "studio-btn studio-btn--secondary");
    spotifyBtn.href = "/api/spotify/login";
    spotifyBtn.textContent = "Connect Spotify";
    actionRow.appendChild(spotifyBtn);

    const testWebhookBtn = el("button", "studio-btn studio-btn--secondary");
    testWebhookBtn.type = "button";
    testWebhookBtn.textContent = "Send Test Webhook";
    testWebhookBtn.hidden = true;
    actionRow.appendChild(testWebhookBtn);
    integrationBox.appendChild(actionRow);

    const webhookHint = el("p", "studio-hint");
    webhookHint.hidden = true;
    integrationBox.appendChild(webhookHint);

    activityGroup.appendChild(integrationBox);
    sec.appendChild(activityGroup);

    fetch("/api/activity/webhook-info")
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (!info) {
          statusLine.textContent = "Sign in to manage Spotify & Webhook.";
          return;
        }
        spotifyBtn.textContent = info.spotify_connected ? "Reconnect Spotify" : "Connect Spotify";
        statusLine.textContent = info.spotify_connected
          ? "Spotify: Connected"
          : info.spotify_configured
            ? "Spotify: Not connected yet — click Connect Spotify"
            : "Spotify: Missing client credentials in .env";

        webhookHint.textContent = `POST ${window.location.origin}${info.endpoint} · X-Webhook-Secret: ${info.secret}`;
        webhookHint.hidden = false;
        testWebhookBtn.hidden = false;
        testWebhookBtn.onclick = async () => {
          const res = await fetch(info.endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Webhook-Secret": info.secret,
            },
            body: JSON.stringify({
              source: "studio",
              title: "Test activity ping",
              detail: "Webhook endpoint verified from Setup",
            }),
          });
          showToast(res.ok ? "Test webhook sent" : "Webhook test failed", !res.ok);
        };
      })
      .catch(() => {
        statusLine.textContent = "Could not load integration status.";
      });
  }

  function renderLinksTab() {
    const sec = sections.links;
    sec.replaceChildren();

    const headerRow = el("div", "editor-item__bar");
    headerRow.appendChild(groupTitle(`Icon Links (${draft.links.length})`));
    const addBtn = el("button", "studio-btn studio-btn--primary studio-btn--sm", "+ Add Link");
    addBtn.type = "button";
    addBtn.addEventListener("click", () => {
      draft.links.push({
        id: makeId("link"),
        platform: "github",
        label: "GitHub",
        url: "https://github.com",
      });
      markDirty();
      renderLinksTab();
    });
    headerRow.appendChild(addBtn);
    sec.appendChild(headerRow);

    const list = el("div", "editor-list");
    draft.links.forEach((link, idx) => {
      const card = el("div", "editor-item");
      const bar = el("div", "editor-item__bar");
      const title = el("span", "editor-item__title", link.label || link.platform);
      bar.appendChild(title);
      bar.appendChild(
        reorderControls(idx, draft.links.length, {
          onMove: (delta) => {
            swapItems(draft.links, idx, idx + delta);
            markDirty();
            renderLinksTab();
          },
          onDelete: () => {
            draft.links.splice(idx, 1);
            markDirty();
            renderLinksTab();
          },
        })
      );
      card.appendChild(bar);

      const row = el("div", "studio-row");
      row.appendChild(
        selectField(
          "Platform",
          link.platform,
          PLATFORM_OPTIONS.map((p) => ({ value: p.id, label: p.label })),
          (v) => {
            const matched = PLATFORM_OPTIONS.find((p) => p.id === v);
            if (matched && (!link.label || PLATFORM_OPTIONS.some((p) => p.label === link.label))) {
              link.label = matched.label;
            }
            link.platform = v;
            markDirty();
            renderLinksTab();
          }
        )
      );
      row.appendChild(
        textField("Tooltip Label", link.label, { maxLength: 60 }, (v) => {
          link.label = v;
          title.textContent = v || link.platform;
          markDirty();
        })
      );
      card.appendChild(row);

      card.appendChild(
        textField(
          "URL (https:// or mailto:)",
          link.url,
          { placeholder: "https://..." },
          (v) => {
            link.url = v;
            markDirty();
          }
        )
      );

      list.appendChild(card);
    });

    if (draft.links.length === 0) {
      list.appendChild(el("p", "upload-box__hint", "No links yet. Add social or portfolio icons above."));
    }
    sec.appendChild(list);
  }

  let stackModalBound = false;
  let stackEditIdx = -1;

  function ensureStackModal() {
    const dialog = document.getElementById("stack-editor-dialog");
    const form = document.getElementById("stack-editor-form");
    const previewEl = document.getElementById("stack-dialog-preview");
    const titleEl = document.getElementById("stack-dialog-title");
    const nameInput = document.getElementById("stack-dialog-name");
    const catInput = document.getElementById("stack-dialog-category");
    const iconSelect = document.getElementById("stack-dialog-icon");
    const delBtn = document.getElementById("stack-dialog-delete");
    const cancelBtn = document.getElementById("stack-dialog-cancel");
    const saveBtn = document.getElementById("stack-dialog-save");
    if (!dialog || !form || !nameInput || !catInput || !iconSelect) return null;

    if (iconSelect.options.length === 0) {
      for (const opt of TECH_ICON_OPTIONS) {
        const o = document.createElement("option");
        o.value = opt.id;
        o.textContent = opt.label;
        iconSelect.appendChild(o);
      }
    }

    const syncModalPreview = () => {
      if (!previewEl) return;
      const iconVal = iconSelect.value === "auto" ? null : iconSelect.value;
      previewEl.replaceChildren(
        createTechIcon(nameInput.value.trim() || "Tool", catInput.value.trim(), iconVal)
      );
    };

    if (!stackModalBound) {
      stackModalBound = true;
      nameInput.addEventListener("input", syncModalPreview);
      catInput.addEventListener("input", syncModalPreview);
      iconSelect.addEventListener("change", syncModalPreview);
      cancelBtn?.addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
      });
      delBtn?.addEventListener("click", () => {
        if (stackEditIdx >= 0 && stackEditIdx < draft.stacks.length) {
          draft.stacks.splice(stackEditIdx, 1);
          markDirty();
          renderProjectsTab();
        }
        dialog.close();
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = nameInput.value.trim();
        if (!name) return;
        const category = catInput.value.trim() || "General";
        const icon = iconSelect.value === "auto" ? null : iconSelect.value;
        if (stackEditIdx >= 0 && stackEditIdx < draft.stacks.length) {
          draft.stacks[stackEditIdx].name = name;
          draft.stacks[stackEditIdx].category = category;
          draft.stacks[stackEditIdx].icon = icon;
        } else {
          draft.stacks.push({
            id: makeId("stack"),
            name,
            category,
            icon,
          });
        }
        markDirty();
        renderProjectsTab();
        dialog.close();
      });
    }

    return {
      open(idx = -1) {
        stackEditIdx = idx;
        const editing = idx >= 0 && idx < draft.stacks.length;
        const item = editing ? draft.stacks[idx] : null;
        titleEl.textContent = editing ? "Edit Stack" : "Add Stack";
        saveBtn.textContent = editing ? "Save" : "Add";
        if (delBtn) delBtn.hidden = !editing;
        nameInput.value = item ? item.name || "" : "";
        catInput.value = item
          ? item.category || ""
          : draft.stacks[draft.stacks.length - 1]?.category || "Backend";
        iconSelect.value = item?.icon || "auto";
        syncModalPreview();
        dialog.showModal();
        nameInput.focus();
        if (editing) nameInput.select();
      },
    };
  }

  function renderProjectsTab() {
    const sec = sections.projects;
    sec.replaceChildren();
    draft.stacks = Array.isArray(draft.stacks) ? draft.stacks : [];

    // Category suggestions datalist for clean grouping
    let catList = document.getElementById("stack-category-presets");
    if (!catList) {
      catList = document.createElement("datalist");
      catList.id = "stack-category-presets";
      document.body.appendChild(catList);
    }
    const presetCats = new Set([
      "Frontend",
      "Backend",
      "Build System",
      "Database",
      "DevOps & Infra",
      "Tools",
      ...draft.stacks.map((s) => (s.category || "").trim()).filter(Boolean),
    ]);
    catList.replaceChildren();
    for (const preset of presetCats) {
      const opt = document.createElement("option");
      opt.value = preset;
      catList.appendChild(opt);
    }

    const stackModal = ensureStackModal();

    // Tech Stack compact draggable queue group
    const stackGroup = el("div", "studio-group");
    const stackHeader = el("div", "editor-item__bar");
    stackHeader.appendChild(groupTitle(`Tech Stack (${draft.stacks.length})`));
    const addStackBtn = el("button", "studio-btn studio-btn--primary studio-btn--sm", "+ Add Stack");
    addStackBtn.type = "button";
    addStackBtn.addEventListener("click", () => stackModal?.open(-1));
    stackHeader.appendChild(addStackBtn);
    stackGroup.appendChild(stackHeader);

    if (draft.stacks.length > 0) {
      stackGroup.appendChild(
        el("p", "upload-box__hint", "Drag untuk ubah urutan · klik item untuk edit")
      );
    }

    const stackList = el("div", "stack-queue-list");
    let dragFromIdx = -1;

    const clearDropIndicators = () => {
      stackList
        .querySelectorAll(".is-drop-before, .is-drop-after")
        .forEach((n) => n.classList.remove("is-drop-before", "is-drop-after"));
    };

    draft.stacks.forEach((item, idx) => {
      const row = el("div", "stack-queue-item");
      row.draggable = true;
      row.tabIndex = 0;
      row.setAttribute("role", "button");
      row.setAttribute("aria-label", `Edit ${item.name || "Tool"} (${item.category || "General"})`);

      const grip = el("span", "stack-queue-item__grip", "⋮⋮");
      grip.setAttribute("aria-hidden", "true");
      row.appendChild(grip);

      const iconPreview = el("span", "stack-queue-item__icon");
      iconPreview.appendChild(createTechIcon(item.name, item.category, item.icon));
      row.appendChild(iconPreview);

      const nameEl = el("span", "stack-queue-item__name", item.name || "Tool");
      row.appendChild(nameEl);

      const catEl = el("span", "stack-queue-item__cat", item.category || "General");
      row.appendChild(catEl);

      const delBtn = el("button", "icon-btn icon-btn--danger stack-queue-item__del");
      delBtn.type = "button";
      delBtn.setAttribute("aria-label", `Delete ${item.name || "Tool"}`);
      delBtn.appendChild(createIcon("trash"));
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        draft.stacks.splice(idx, 1);
        markDirty();
        renderProjectsTab();
      });
      row.appendChild(delBtn);

      row.addEventListener("click", () => stackModal?.open(idx));
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          stackModal?.open(idx);
        }
      });

      // HTML5 Drag & Drop queue reordering
      row.addEventListener("dragstart", (e) => {
        dragFromIdx = idx;
        row.classList.add("is-dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", String(idx));
        }
      });

      row.addEventListener("dragover", (e) => {
        if (dragFromIdx === -1 || dragFromIdx === idx) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        clearDropIndicators();
        const rect = row.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        row.classList.add(after ? "is-drop-after" : "is-drop-before");
      });

      row.addEventListener("dragleave", () => {
        row.classList.remove("is-drop-before", "is-drop-after");
      });

      row.addEventListener("drop", (e) => {
        e.preventDefault();
        if (dragFromIdx === -1 || dragFromIdx === idx) {
          clearDropIndicators();
          return;
        }
        const rect = row.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        const [moved] = draft.stacks.splice(dragFromIdx, 1);
        let insertAt = idx + (after ? 1 : 0);
        if (dragFromIdx < insertAt) insertAt -= 1;
        draft.stacks.splice(insertAt, 0, moved);
        dragFromIdx = -1;
        clearDropIndicators();
        markDirty();
        renderProjectsTab();
      });

      row.addEventListener("dragend", () => {
        dragFromIdx = -1;
        row.classList.remove("is-dragging");
        clearDropIndicators();
      });

      stackList.appendChild(row);
    });

    if (draft.stacks.length === 0) {
      stackList.appendChild(el("p", "upload-box__hint", "No tech stack items yet. Click + Add Stack."));
    }
    stackGroup.appendChild(stackList);
    sec.appendChild(stackGroup);

    // Projects editor group
    const headerRow = el("div", "editor-item__bar");
    headerRow.appendChild(groupTitle(`Projects (${draft.projects.length})`));
    const addBtn = el("button", "studio-btn studio-btn--primary studio-btn--sm", "+ Add Project");
    addBtn.type = "button";
    addBtn.addEventListener("click", () => {
      draft.projects.unshift({
        id: makeId("proj"),
        title: "New Project",
        year: String(new Date().getFullYear()),
        description: "",
        tags: [],
        live_url: null,
        repo_url: null,
        thumbnail_url: null,
      });
      markDirty();
      renderProjectsTab();
    });
    headerRow.appendChild(addBtn);
    sec.appendChild(headerRow);

    const list = el("div", "editor-list");
    draft.projects.forEach((proj, idx) => {
      const card = el("div", "editor-item");
      const bar = el("div", "editor-item__bar");
      const title = el("span", "editor-item__title", proj.title || "Untitled");
      bar.appendChild(title);
      bar.appendChild(
        reorderControls(idx, draft.projects.length, {
          onMove: (delta) => {
            swapItems(draft.projects, idx, idx + delta);
            markDirty();
            renderProjectsTab();
          },
          onDelete: async () => {
            await deleteUnusedDraftUpload(proj.thumbnail_url);
            draft.projects.splice(idx, 1);
            markDirty();
            renderProjectsTab();
          },
        })
      );
      card.appendChild(bar);

      const row1 = el("div", "studio-row");
      row1.appendChild(
        textField("Project Title", proj.title, { maxLength: 100 }, (v) => {
          proj.title = v;
          title.textContent = v || "Untitled";
          markDirty();
        })
      );
      row1.appendChild(
        textField("Year / Tag", proj.year, { maxLength: 32 }, (v) => {
          proj.year = v;
          markDirty();
        })
      );
      card.appendChild(row1);

      card.appendChild(
        textareaField("Description", proj.description, { maxLength: 400 }, (v) => {
          proj.description = v;
          markDirty();
        })
      );

      card.appendChild(
        textField(
          "Tech Tags (comma separated)",
          (proj.tags || []).join(", "),
          { placeholder: "Rust, WebGL, CSS" },
          (v) => {
            proj.tags = v
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 8);
            markDirty();
          }
        )
      );

      const row2 = el("div", "studio-row");
      row2.appendChild(
        textField("Live URL", proj.live_url || "", { placeholder: "https://..." }, (v) => {
          proj.live_url = v.trim() || null;
          markDirty();
        })
      );
      row2.appendChild(
        textField("Repo URL", proj.repo_url || "", { placeholder: "https://github.com/..." }, (v) => {
          proj.repo_url = v.trim() || null;
          markDirty();
        })
      );
      card.appendChild(row2);

      card.appendChild(
        createUploadBox({
          accept: "image/png,image/jpeg,image/webp,image/gif",
          buttonLabel: proj.thumbnail_url ? "Replace Thumbnail" : "Upload Thumbnail",
          hint: "Optional 16:9 preview image (max 5 MB).",
          hasValue: Boolean(proj.thumbnail_url),
          onUpload: async (file, setProgress) => {
            const prev = proj.thumbnail_url;
            const res = await uploadAsset("thumbnail", file, setProgress);
            await deleteUnusedDraftUpload(prev);
            proj.thumbnail_url = res.url;
            markDirty();
            renderProjectsTab();
            showToast("Thumbnail uploaded");
          },
          onClear: async () => {
            const prev = proj.thumbnail_url;
            proj.thumbnail_url = null;
            await deleteUnusedDraftUpload(prev);
            markDirty();
            renderProjectsTab();
          },
        })
      );

      list.appendChild(card);
    });

    if (draft.projects.length === 0) {
      list.appendChild(el("p", "upload-box__hint", "No projects yet. Click + Add Project."));
    }
    sec.appendChild(list);

    // Websites & Subdomains editor group
    if (!draft.sites || typeof draft.sites !== "object") {
      draft.sites = { main_domain: "", main_url: null, subdomains: [] };
    }
    draft.sites.subdomains = Array.isArray(draft.sites.subdomains) ? draft.sites.subdomains : [];

    const sitesGroup = el("div", "studio-group");
    const sitesHeader = el("div", "editor-item__bar");
    sitesHeader.appendChild(groupTitle(`Websites (${draft.sites.subdomains.length})`));
    const addSubBtn = el("button", "studio-btn studio-btn--primary studio-btn--sm", "+ Add Subdomain");
    addSubBtn.type = "button";
    addSubBtn.addEventListener("click", () => {
      const baseDomain = (draft.sites.main_domain || "").trim() || window.location.hostname || "example.com";
      draft.sites.subdomains.push({
        id: makeId("sub"),
        host: `app.${baseDomain}`,
        label: "",
        url: `https://app.${baseDomain}`,
      });
      markDirty();
      renderProjectsTab();
    });
    sitesHeader.appendChild(addSubBtn);
    sitesGroup.appendChild(sitesHeader);

    const domainRow = el("div", "studio-row");
    domainRow.appendChild(
      textField(
        "Main Domain",
        draft.sites.main_domain || "",
        { maxLength: 100, placeholder: "vulnstack.xyz" },
        (v) => {
          draft.sites.main_domain = v.trim();
          markDirty();
        }
      )
    );
    domainRow.appendChild(
      textField(
        "Main URL (optional)",
        draft.sites.main_url || "",
        { placeholder: "https://vulnstack.xyz" },
        (v) => {
          draft.sites.main_url = v.trim() || null;
          markDirty();
        }
      )
    );
    sitesGroup.appendChild(domainRow);

    const subList = el("div", "editor-list");
    draft.sites.subdomains.forEach((sub, idx) => {
      const card = el("div", "editor-item");
      const bar = el("div", "editor-item__bar");
      const title = el("span", "editor-item__title", sub.host || "subdomain");
      bar.appendChild(title);
      bar.appendChild(
        reorderControls(idx, draft.sites.subdomains.length, {
          onMove: (delta) => {
            swapItems(draft.sites.subdomains, idx, idx + delta);
            markDirty();
            renderProjectsTab();
          },
          onDelete: () => {
            draft.sites.subdomains.splice(idx, 1);
            markDirty();
            renderProjectsTab();
          },
        })
      );
      card.appendChild(bar);

      const sRow = el("div", "studio-row");
      sRow.appendChild(
        textField(
          "Subdomain",
          sub.host || "",
          { maxLength: 100, placeholder: "blog.vulnstack.xyz" },
          (v) => {
            sub.host = v;
            title.textContent = v || "subdomain";
            markDirty();
          }
        )
      );
      sRow.appendChild(
        textField(
          "Short Label",
          sub.label || "",
          { maxLength: 80, placeholder: "Blog / API / Docs" },
          (v) => {
            sub.label = v;
            markDirty();
          }
        )
      );
      card.appendChild(sRow);

      card.appendChild(
        textField(
          "URL (https://)",
          sub.url || "",
          { placeholder: "https://blog.vulnstack.xyz" },
          (v) => {
            sub.url = v.trim();
            markDirty();
          }
        )
      );
      subList.appendChild(card);
    });

    if (draft.sites.subdomains.length === 0) {
      subList.appendChild(
        el("p", "upload-box__hint", "No subdomains yet. Click + Add Subdomain to populate the Websites view.")
      );
    }
    sitesGroup.appendChild(subList);
    sec.appendChild(sitesGroup);
  }

  function renderThemeTab() {
    const sec = sections.theme;
    sec.replaceChildren();
    const t = draft.theme;

    // Card & Drawer Visual Motif
    const styleGroup = el("div", "studio-group");
    styleGroup.appendChild(groupTitle("Card & Drawer Style"));
    styleGroup.appendChild(
      segmentedControl(
        t.card_style || "minimal",
        [
          { value: "minimal", label: "Minimal" },
          { value: "cabinet", label: "Cabinet" },
          { value: "cafe", label: "Cafe" },
          { value: "terminal", label: "Terminal" },
        ],
        (v) => {
          t.card_style = v;
          markDirty();
          renderThemeTab();
        }
      )
    );
    sec.appendChild(styleGroup);

    // Presets
    const presetGroup = el("div", "studio-group");
    presetGroup.appendChild(groupTitle("Theme Presets"));
    const grid = el("div", "preset-grid");
    for (const preset of THEME_PRESETS) {
      const btn = el("button", "preset-btn");
      btn.type = "button";
      const swatch = el("span", "preset-btn__swatch");
      swatch.style.background = `linear-gradient(135deg, ${preset.swatch[0]} 50%, ${preset.swatch[1]} 50%)`;
      btn.appendChild(swatch);
      btn.appendChild(el("span", "", preset.name));
      btn.addEventListener("click", () => {
        Object.assign(draft.theme, preset.values);
        markDirty();
        renderThemeTab();
      });
      grid.appendChild(btn);
    }
    presetGroup.appendChild(grid);
    sec.appendChild(presetGroup);

    // Full-Viewport Background
    const bgGroup = el("div", "studio-group");
    bgGroup.appendChild(groupTitle("Full-Viewport Background"));

    const modeField = el("div", "studio-field");
    modeField.appendChild(labelSpan("Background Type"));
    modeField.appendChild(
      segmentedControl(
        t.background_mode,
        [
          { value: "video", label: "Video" },
          { value: "solid", label: "Solid Color" },
        ],
        (v) => {
          t.background_mode = v;
          markDirty();
          renderThemeTab();
        }
      )
    );
    bgGroup.appendChild(modeField);

    if (t.background_mode === "video") {
      bgGroup.appendChild(
        createUploadBox({
          accept: "video/mp4,video/webm",
          buttonLabel: t.background_video_url ? "Replace Background Video" : "Upload Background Video",
          hint: "MP4 or WebM up to 50 MB. Loops silently behind the entire page.",
          hasValue: Boolean(t.background_video_url),
          onUpload: async (file, setProgress) => {
            const prev = t.background_video_url;
            const res = await uploadAsset("video", file, setProgress);
            await deleteUnusedDraftUpload(prev);
            t.background_video_url = res.url;
            markDirty();
            renderThemeTab();
            showToast("Background video uploaded");
          },
          onClear: async () => {
            const prev = t.background_video_url;
            t.background_video_url = null;
            await deleteUnusedDraftUpload(prev);
            markDirty();
            renderThemeTab();
          },
        })
      );

      bgGroup.appendChild(
        textField(
          "Or Direct Video URL (.mp4 / .webm)",
          t.background_video_url || "",
          { placeholder: "https://..." },
          (v) => {
            t.background_video_url = v.trim() || null;
            markDirty();
          }
        )
      );

      const muteLabel = el("label", "studio-checkbox");
      const muteCheck = document.createElement("input");
      muteCheck.type = "checkbox";
      muteCheck.checked = Boolean(t.video_muted);
      muteCheck.addEventListener("change", () => {
        t.video_muted = muteCheck.checked;
        markDirty();
      });
      muteLabel.appendChild(muteCheck);
      muteLabel.appendChild(el("span", "", "Mute background video"));
      bgGroup.appendChild(muteLabel);
    }

    bgGroup.appendChild(
      colorField("Fallback / Solid Background", t.background_color, (v) => {
        t.background_color = v;
        markDirty();
      })
    );

    bgGroup.appendChild(
      rangeField(
        "Background Dark Scrim",
        t.background_overlay,
        { min: 0, max: 0.85, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
        (v) => {
          t.background_overlay = Number(v);
          markDirty();
        }
      )
    );
    sec.appendChild(bgGroup);

    // Card Surface & Colors
    const cardGroup = el("div", "studio-group");
    cardGroup.appendChild(groupTitle("Card & Drawer Surface"));

    const colorRow1 = el("div", "studio-row");
    colorRow1.appendChild(
      colorField("Card Surface", t.card_bg, (v) => {
        t.card_bg = v;
        markDirty();
      })
    );
    colorRow1.appendChild(
      colorField("Accent Color", t.accent_color, (v) => {
        t.accent_color = v;
        markDirty();
      })
    );
    cardGroup.appendChild(colorRow1);

    cardGroup.appendChild(
      colorField("Text Color", t.text_color, (v) => {
        t.text_color = v;
        markDirty();
      })
    );

    cardGroup.appendChild(
      rangeField(
        "Card Opacity",
        t.card_opacity,
        { min: 0.3, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
        (v) => {
          t.card_opacity = Number(v);
          markDirty();
        }
      )
    );

    cardGroup.appendChild(
      rangeField(
        "Backdrop Blur",
        t.card_blur,
        { min: 0, max: 32, step: 1, format: (v) => `${v}px` },
        (v) => {
          t.card_blur = Math.round(Number(v));
          markDirty();
        }
      )
    );

    cardGroup.appendChild(
      rangeField(
        "Corner Radius",
        t.card_radius,
        { min: 0, max: 28, step: 1, format: (v) => `${v}px` },
        (v) => {
          t.card_radius = Math.round(Number(v));
          markDirty();
        }
      )
    );
    sec.appendChild(cardGroup);
  }

  function renderFontsPinTab() {
    const sec = sections.fonts;
    sec.replaceChildren();
    const t = draft.theme;

    const fontOptions = [
      ...(t.custom_fonts || []).map((f) => ({ value: f.name, label: `${f.name} (Uploaded)` })),
      ...GOOGLE_FONT_PRESETS.map((p) => ({ value: p.name, label: p.name })),
    ];

    const typoGroup = el("div", "studio-group");
    typoGroup.appendChild(groupTitle("Typography"));
    typoGroup.appendChild(
      selectField("Display Font (Name & Titles)", t.display_font, fontOptions, (v) => {
        t.display_font = v;
        markDirty();
      })
    );
    typoGroup.appendChild(
      selectField("Body Font (Bio & Details)", t.body_font, fontOptions, (v) => {
        t.body_font = v;
        markDirty();
      })
    );

    const scaleField = el("div", "studio-field");
    scaleField.appendChild(labelSpan("Text Scale"));
    scaleField.appendChild(
      segmentedControl(
        t.font_scale,
        [
          { value: "compact", label: "Compact" },
          { value: "default", label: "Default" },
          { value: "comfortable", label: "Large" },
        ],
        (v) => {
          t.font_scale = v;
          markDirty();
          renderFontsPinTab();
        }
      )
    );
    typoGroup.appendChild(scaleField);
    sec.appendChild(typoGroup);

    // Custom Font Uploads
    const customFontGroup = el("div", "studio-group");
    customFontGroup.appendChild(groupTitle("Upload Custom Font"));
    customFontGroup.appendChild(
      createUploadBox({
        accept: ".woff2,.woff,.ttf,.otf",
        buttonLabel: "Upload Font File",
        hint: "Supports .woff2, .woff, .ttf, .otf (max 5 MB). Immediately selectable above.",
        hasValue: false,
        onUpload: async (file, setProgress) => {
          const res = await uploadAsset("font", file, setProgress);
          const fontName = deriveFontName(file.name);
          t.custom_fonts = t.custom_fonts || [];
          t.custom_fonts.push({
            id: makeId("font"),
            name: fontName,
            url: res.url,
            format: res.format || "woff2",
          });
          t.display_font = fontName;
          markDirty();
          renderFontsPinTab();
          showToast(`Font "${fontName}" ready`);
        },
      })
    );

    if ((t.custom_fonts || []).length > 0) {
      const list = el("div", "editor-list");
      t.custom_fonts.forEach((font, idx) => {
        const item = el("div", "editor-item");
        const bar = el("div", "editor-item__bar");
        bar.appendChild(el("span", "editor-item__title", font.name));
        const delBtn = el("button", "studio-btn studio-btn--danger studio-btn--sm", "Remove");
        delBtn.type = "button";
        delBtn.addEventListener("click", async () => {
          await deleteUnusedDraftUpload(font.url);
          t.custom_fonts.splice(idx, 1);
          if (t.display_font === font.name) t.display_font = "Instrument Serif";
          if (t.body_font === font.name) t.body_font = "Plus Jakarta Sans";
          markDirty();
          renderFontsPinTab();
        });
        bar.appendChild(delBtn);
        item.appendChild(bar);
        list.appendChild(item);
      });
      customFontGroup.appendChild(list);
    }
    sec.appendChild(customFontGroup);

    // Security / Owner Login Credentials
    const authGroup = el("div", "studio-group");
    authGroup.appendChild(groupTitle("Setup Login (15-Min Token)"));
    const auth = getAuthStatus();

    if (auth.env_managed) {
      authGroup.appendChild(
        el(
          "p",
          "upload-box__hint",
          "Login credentials are managed via ADMIN_USERNAME and ADMIN_PASSWORD environment variables."
        )
      );
    } else {
      authGroup.appendChild(
        el(
          "p",
          "upload-box__hint",
          auth.username
            ? `Signed in as "${auth.username}". Session token automatically expires after 15 minutes.`
            : "Update your owner username and password. Session token expires after 15 minutes."
        )
      );

      const credForm = el("form", "studio-field");
      const userInput = el("input", "studio-input");
      userInput.type = "text";
      userInput.minLength = 3;
      userInput.maxLength = 64;
      userInput.placeholder = "Username";
      userInput.value = auth.username || "";
      credForm.appendChild(userInput);

      const passInput = el("input", "studio-input");
      passInput.type = "password";
      passInput.minLength = 4;
      passInput.maxLength = 128;
      passInput.placeholder = "New Password (min 4 chars)";
      credForm.appendChild(passInput);

      const actions = el("div", "upload-box__actions");
      const updateBtn = el(
        "button",
        "studio-btn studio-btn--primary studio-btn--sm",
        "Update Login"
      );
      updateBtn.type = "submit";
      actions.appendChild(updateBtn);

      credForm.appendChild(actions);
      credForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const username = userInput.value.trim();
        const password = passInput.value;
        if (username.length < 3) {
          showToast("Username must be at least 3 characters", true);
          return;
        }
        if (password.length < 4) {
          showToast("Password must be at least 4 characters", true);
          return;
        }
        const res = await fetch("/api/auth/credentials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });
        if (res.status === 401) {
          onAuthChanged({ ...getAuthStatus(), authenticated: false });
          openLoginDialog();
          return;
        }
        const data = await res.json();
        if (res.ok) {
          onAuthChanged(data);
          passInput.value = "";
          renderFontsPinTab();
          showToast("Login credentials updated");
        } else {
          showToast(data.error || "Failed to update login", true);
        }
      });
      authGroup.appendChild(credForm);
    }

    sec.appendChild(authGroup);
  }

  // Small DOM builders
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function groupTitle(text) {
    return el("h3", "studio-group__title", text);
  }

  function labelSpan(text) {
    const span = el("span", "studio-field__label-row", text);
    return span;
  }

  function textField(label, value, opts, onInput) {
    const wrap = el("label", "studio-field");
    wrap.appendChild(labelSpan(label));
    const input = el("input", "studio-input");
    input.type = "text";
    input.value = value || "";
    if (opts?.maxLength) input.maxLength = opts.maxLength;
    if (opts?.placeholder) input.placeholder = opts.placeholder;
    input.addEventListener("input", () => onInput(input.value));
    wrap.appendChild(input);
    return wrap;
  }

  function textareaField(label, value, opts, onInput) {
    const wrap = el("label", "studio-field");
    wrap.appendChild(labelSpan(label));
    const ta = el("textarea", "studio-textarea");
    ta.value = value || "";
    if (opts?.maxLength) ta.maxLength = opts.maxLength;
    ta.addEventListener("input", () => onInput(ta.value));
    wrap.appendChild(ta);
    return wrap;
  }

  function selectField(label, value, options, onChange) {
    const wrap = el("label", "studio-field");
    wrap.appendChild(labelSpan(label));
    const select = el("select", "studio-select");
    for (const opt of options) {
      const o = document.createElement("option");
      o.value = opt.value;
      o.textContent = opt.label;
      if (opt.value === value) o.selected = true;
      select.appendChild(o);
    }
    select.addEventListener("change", () => onChange(select.value));
    wrap.appendChild(select);
    return wrap;
  }

  function colorField(label, value, onChange) {
    const wrap = el("label", "studio-field");
    wrap.appendChild(labelSpan(label));
    const row = el("div", "studio-color-row");
    const picker = el("input", "studio-color-picker");
    picker.type = "color";
    picker.value = /^#[0-9a-f]{6}$/i.test(value) ? value : "#0f1012";
    const hex = el("input", "studio-input");
    hex.type = "text";
    hex.maxLength = 7;
    hex.value = picker.value;

    picker.addEventListener("input", () => {
      hex.value = picker.value;
      onChange(picker.value);
    });
    hex.addEventListener("input", () => {
      if (/^#[0-9a-f]{6}$/i.test(hex.value.trim())) {
        picker.value = hex.value.trim();
        onChange(picker.value);
      }
    });

    row.appendChild(picker);
    row.appendChild(hex);
    wrap.appendChild(row);
    return wrap;
  }

  function rangeField(label, value, opts, onChange) {
    const wrap = el("label", "studio-field");
    const top = el("span", "studio-field__label-row");
    top.appendChild(el("span", "", label));
    const readout = el("span", "studio-field__value", opts.format(value));
    top.appendChild(readout);
    wrap.appendChild(top);

    const range = el("input", "studio-range");
    range.type = "range";
    range.min = String(opts.min);
    range.max = String(opts.max);
    range.step = String(opts.step);
    range.value = String(value);
    range.addEventListener("input", () => {
      readout.textContent = opts.format(range.value);
      onChange(range.value);
    });
    wrap.appendChild(range);
    return wrap;
  }

  function segmentedControl(current, options, onSelect) {
    const wrap = el("div", "segmented");
    for (const opt of options) {
      const btn = el("button", "segmented__btn", opt.label);
      btn.type = "button";
      if (opt.value === current) btn.classList.add("is-active");
      btn.addEventListener("click", () => onSelect(opt.value));
      wrap.appendChild(btn);
    }
    return wrap;
  }

  function reorderControls(index, total, { onMove, onDelete }) {
    const wrap = el("div", "editor-item__controls");

    const up = el("button", "icon-btn");
    up.type = "button";
    up.title = "Move up";
    up.setAttribute("aria-label", "Move up");
    up.disabled = index === 0;
    up.appendChild(createIcon("up"));
    up.addEventListener("click", () => onMove(-1));

    const down = el("button", "icon-btn");
    down.type = "button";
    down.title = "Move down";
    down.setAttribute("aria-label", "Move down");
    down.disabled = index === total - 1;
    down.appendChild(createIcon("down"));
    down.addEventListener("click", () => onMove(1));

    const del = el("button", "icon-btn");
    del.type = "button";
    del.title = "Remove";
    del.setAttribute("aria-label", "Remove item");
    del.appendChild(createIcon("trash"));
    del.addEventListener("click", onDelete);

    wrap.appendChild(up);
    wrap.appendChild(down);
    wrap.appendChild(del);
    return wrap;
  }

  function createUploadBox({ accept, buttonLabel, hint, hasValue, onUpload, onClear }) {
    const box = el("div", "upload-box");
    const actions = el("div", "upload-box__actions");

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = accept;
    fileInput.hidden = true;

    const trigger = el("button", "studio-btn studio-btn--secondary studio-btn--sm", buttonLabel);
    trigger.type = "button";
    trigger.addEventListener("click", () => fileInput.click());
    actions.appendChild(trigger);

    if (hasValue && onClear) {
      const clearBtn = el("button", "studio-btn studio-btn--danger studio-btn--sm", "Remove");
      clearBtn.type = "button";
      clearBtn.addEventListener("click", onClear);
      actions.appendChild(clearBtn);
    }

    const progressWrap = el("div", "upload-progress");
    progressWrap.hidden = true;
    const progressBar = el("div", "upload-progress__bar");
    progressWrap.appendChild(progressBar);

    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      progressWrap.hidden = false;
      progressBar.style.width = "0%";
      trigger.disabled = true;
      try {
        await onUpload(file, (pct) => {
          progressBar.style.width = `${pct}%`;
        });
      } catch (err) {
        showToast(err.message || "Upload failed", true);
      } finally {
        trigger.disabled = false;
        progressWrap.hidden = true;
        fileInput.value = "";
      }
    });

    box.appendChild(fileInput);
    box.appendChild(actions);
    box.appendChild(progressWrap);
    box.appendChild(el("p", "upload-box__hint", hint));
    return box;
  }

  function swapItems(arr, a, b) {
    if (b < 0 || b >= arr.length) return;
    [arr[a], arr[b]] = [arr[b], arr[a]];
  }

  return { open, close, isOpen, syncLockButton };
}
