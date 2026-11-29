export const GOOGLE_FONT_PRESETS = [
  { name: "Instrument Serif", query: "Instrument+Serif:ital@0;1", stack: '"Instrument Serif", Georgia, serif' },
  { name: "Fraunces", query: "Fraunces:opsz,wght@9..144,400;9..144,600", stack: '"Fraunces", Georgia, serif' },
  { name: "Syne", query: "Syne:wght@500;700", stack: '"Syne", sans-serif' },
  { name: "Plus Jakarta Sans", query: "Plus+Jakarta+Sans:wght@400;500;600;700", stack: '"Plus Jakarta Sans", sans-serif' },
  { name: "DM Sans", query: "DM+Sans:wght@400;500;700", stack: '"DM Sans", sans-serif' },
  { name: "Outfit", query: "Outfit:wght@400;500;600;700", stack: '"Outfit", sans-serif' },
  { name: "Sora", query: "Sora:wght@400;500;600;700", stack: '"Sora", sans-serif' },
  { name: "JetBrains Mono", query: "JetBrains+Mono:wght@400;500;600", stack: '"JetBrains Mono", monospace' },
  { name: "Space Mono", query: "Space+Mono:wght@400;700", stack: '"Space Mono", monospace' },
  { name: "System UI", query: null, stack: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
];

const loadedFontFaces = new Map();

export function syncFonts(theme) {
  const customFonts = Array.isArray(theme.custom_fonts) ? theme.custom_fonts : [];

  // Register any newly uploaded custom fonts dynamically
  for (const font of customFonts) {
    if (!font?.name || !font?.url) continue;
    const key = `${font.name}::${font.url}`;
    if (!loadedFontFaces.has(key)) {
      loadedFontFaces.set(key, true);
      if (typeof FontFace !== "undefined") {
        const safeUrl = encodeURI(font.url);
        const face = new FontFace(font.name, `url("${safeUrl}")`);
        face
          .load()
          .then((loaded) => {
            document.fonts.add(loaded);
          })
          .catch(() => {
            // @font-face fallback style block below handles edge cases
          });
      }
    }
  }

  // Keep a fallback @font-face style element synchronized
  let styleEl = document.getElementById("custom-fonts-style");
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "custom-fonts-style";
    document.head.appendChild(styleEl);
  }
  const rules = customFonts
    .filter((f) => f?.name && f?.url)
    .map((f) => {
      const safeFamily = f.name.replace(/["\\]/g, "");
      const safeUrl = encodeURI(f.url);
      const fmt = ["woff2", "woff", "truetype", "opentype"].includes(f.format)
        ? f.format
        : "woff2";
      return `@font-face { font-family: "${safeFamily}"; src: url("${safeUrl}") format("${fmt}"); font-display: swap; }`;
    });
  styleEl.textContent = rules.join("\n");

  // Update Google Fonts stylesheet only for selected preset Google Fonts
  const selected = new Set([theme.display_font, theme.body_font]);
  const queries = [];
  for (const preset of GOOGLE_FONT_PRESETS) {
    if (preset.query && selected.has(preset.name)) {
      queries.push(`family=${preset.query}`);
    }
  }

  const linkEl = document.getElementById("google-fonts-link");
  if (linkEl) {
    if (queries.length > 0) {
      const nextHref = `https://fonts.googleapis.com/css2?${queries.join("&")}&display=swap`;
      if (linkEl.getAttribute("href") !== nextHref) {
        linkEl.setAttribute("href", nextHref);
      }
    } else {
      linkEl.removeAttribute("href");
    }
  }
}

export function resolveFontStack(fontName, customFonts = []) {
  const custom = customFonts.find((f) => f.name === fontName);
  if (custom) {
    const safeFamily = custom.name.replace(/["\\]/g, "");
    return `"${safeFamily}", -apple-system, BlinkMacSystemFont, sans-serif`;
  }
  const preset = GOOGLE_FONT_PRESETS.find((p) => p.name === fontName);
  if (preset) {
    return preset.stack;
  }
  return '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
}

export function deriveFontName(filename) {
  const stem = filename.replace(/\.[^.]+$/, "");
  const cleaned = stem.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.slice(0, 48) || "Custom Font";
}
