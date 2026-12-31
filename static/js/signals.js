// Signal Wall (Server-log Guestbook) — public 1-line notes + owner delete moderation

function formatLogTime(unixSecs) {
  const ms = Number(unixSecs) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) return "--:--";
  const d = new Date(ms);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  if (sameDay) return `${hh}:${mm}`;
  const mon = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${mon}/${day} ${hh}:${mm}`;
}

export function createSignalWall({ showToast, isAuthenticated }) {
  const feedEl = document.getElementById("signal-feed");
  const emptyEl = document.getElementById("signal-empty");
  const countEl = document.getElementById("signals-count");
  const formEl = document.getElementById("signal-form");
  const hpInput = document.getElementById("signal-hp");
  const handleInput = document.getElementById("signal-handle");
  const msgInput = document.getElementById("signal-message");
  const submitBtn = document.getElementById("signal-submit");
  const tagBtns = Array.from(document.querySelectorAll(".signal-tag-btn"));

  let signals = [];
  let selectedTag = "ping";

  function render() {
    if (!feedEl) return;
    feedEl.replaceChildren();

    const canModerate = Boolean(isAuthenticated());
    if (countEl) {
      countEl.textContent = signals.length === 1 ? "1 signal" : `${signals.length} signals`;
    }

    const empty = signals.length === 0;
    feedEl.hidden = empty;
    if (emptyEl) emptyEl.hidden = !empty;

    for (const sig of signals) {
      const li = document.createElement("li");
      li.className = "signal-row";

      const time = document.createElement("span");
      time.className = "signal-row__time";
      time.textContent = `[${formatLogTime(sig.created_at)}]`;
      li.appendChild(time);

      const tag = document.createElement("span");
      tag.className = "signal-row__tag";
      tag.dataset.tag = sig.tag || "ping";
      tag.textContent = sig.tag || "ping";
      li.appendChild(tag);

      const handle = document.createElement("span");
      handle.className = "signal-row__handle";
      handle.textContent = `@${sig.handle}`;
      li.appendChild(handle);

      const msg = document.createElement("span");
      msg.className = "signal-row__msg";
      msg.textContent = sig.message;
      li.appendChild(msg);

      if (canModerate) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "signal-row__del";
        del.setAttribute("aria-label", `Delete signal from @${sig.handle}`);
        del.textContent = "×";
        del.addEventListener("click", async () => {
          try {
            const res = await fetch(`/api/signals/${sig.id}`, { method: "DELETE" });
            if (!res.ok) {
              const err = await res.json().catch(() => ({}));
              showToast(err.error || "Failed to delete signal", true);
              return;
            }
            signals = signals.filter((item) => item.id !== sig.id);
            render();
            showToast("Signal removed");
          } catch {
            showToast("Failed to delete signal", true);
          }
        });
        li.appendChild(del);
      }

      feedEl.appendChild(li);
    }
  }

  async function load() {
    try {
      const res = await fetch("/api/signals");
      if (!res.ok) return;
      const data = await res.json();
      signals = Array.isArray(data?.signals) ? data.signals : [];
      render();
    } catch {
      // ignore initial offline error
    }
  }

  tagBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedTag = btn.dataset.tag || "ping";
      tagBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
    });
  });

  if (formEl) {
    formEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      const handle = (handleInput?.value || "").trim();
      const message = (msgInput?.value || "").trim();
      if (!handle || !message) return;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }

      try {
        const res = await fetch("/api/signals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            handle,
            message,
            tag: selectedTag,
            website: hpInput?.value || "",
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(data.error || "Failed to transmit signal", true);
          return;
        }
        signals.unshift(data);
        if (signals.length > 40) signals.length = 40;
        if (msgInput) msgInput.value = "";
        render();
        showToast("Signal transmitted");
      } catch {
        showToast("Unable to connect to server", true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Transmit";
        }
      }
    });
  }

  return { load, render };
}
