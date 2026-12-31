// 7 Deadly Sins & 7 Heavenly Virtues of Code — Dual-Mode Heptagon Ring Diagram + 3D Relic Stage
import { createRelicEngine } from "./relics3d.js?v=20261202b";

const SVG_NS = "http://www.w3.org/2000/svg";

const SINS = [
  {
    num: 1,
    key: "pride",
    title: "pride",
    sub: "no tests",
    counter: "Humility · Automated Tests",
    color: "#b77cff",
    detail: "Shipping untested changes while trusting 'works on my machine' to survive production.",
  },
  {
    num: 2,
    key: "greed",
    title: "greed",
    sub: "over-engineering",
    counter: "Charity · YAGNI & Docs",
    color: "#f0c24b",
    detail: "Building speculative abstractions and microservices where a 20-line function would do.",
  },
  {
    num: 3,
    key: "lust",
    title: "lust",
    sub: "hype chasing",
    counter: "Chastity · Boring Tech",
    color: "#ec5d96",
    detail: "Rewriting stable production systems in a shiny new framework every few months.",
  },
  {
    num: 4,
    key: "envy",
    title: "envy",
    sub: "blind copy-paste",
    counter: "Gratitude · Read the Docs",
    color: "#4ade80",
    detail: "Pasting code from threads or prompts without understanding its edge cases or cost.",
  },
  {
    num: 5,
    key: "gluttony",
    title: "gluttony",
    sub: "dependency bloat",
    counter: "Temperance · Lean Binaries",
    color: "#ff7a1a",
    detail: "Pulling hundreds of megabytes of packages just to format a date or pad a string.",
  },
  {
    num: 6,
    key: "wrath",
    title: "wrath",
    sub: "force push friday",
    counter: "Patience · Safe Rollbacks",
    color: "#ef4444",
    detail: "Running git push --force straight to main on Friday afternoon and silencing CI checks.",
  },
  {
    num: 7,
    key: "sloth",
    title: "sloth",
    sub: "hardcoded secrets",
    counter: "Diligence · Env & Vault",
    color: "#60a5fa",
    detail: "Leaving API tokens, database credentials, and .env files committed in the repository.",
  },
];

const VIRTUES = [
  {
    num: 1,
    key: "humility",
    title: "humility",
    sub: "automated tests",
    counter: "Counters Pride · No Tests",
    color: "#38bdf8",
    detail: "Assume your code can fail — prove every critical path with fast tests and honest reviews.",
  },
  {
    num: 2,
    key: "charity",
    title: "charity",
    sub: "YAGNI & clean docs",
    counter: "Counters Greed · Over-Engineering",
    color: "#fbbf24",
    detail: "Write simple, readable code and clear docs for the next engineer who inherits your repo.",
  },
  {
    num: 3,
    key: "chastity",
    title: "chastity",
    sub: "boring tech",
    counter: "Counters Lust · Hype Chasing",
    color: "#a78bfa",
    detail: "Resist weekly framework churn — choose battle-tested tools that stay calm under load.",
  },
  {
    num: 4,
    key: "gratitude",
    title: "gratitude",
    sub: "read the docs",
    counter: "Counters Envy · Blind Copy-Paste",
    color: "#34d399",
    detail: "Respect the craft by reading official specs, understanding internals, and crediting authors.",
  },
  {
    num: 5,
    key: "temperance",
    title: "temperance",
    sub: "lean binaries",
    counter: "Counters Gluttony · Bloat",
    color: "#f0a53a",
    detail: "Keep dependencies minimal, memory flat, and cold starts instantaneous by default.",
  },
  {
    num: 6,
    key: "patience",
    title: "patience",
    sub: "safe rollbacks",
    counter: "Counters Wrath · Force Push",
    color: "#f472b6",
    detail: "Ship small atomic commits through CI gates with zero-drama rollbacks ready at all times.",
  },
  {
    num: 7,
    key: "diligence",
    title: "diligence",
    sub: "env & vault",
    counter: "Counters Sloth · Secret Leaks",
    color: "#60a5fa",
    detail: "Isolate secrets, validate at every trust boundary, and audit permissions before launch.",
  },
];

const MODE_META = {
  sins: {
    ribbon: "DEADLY",
    main: "SINS",
    desc: "Seven timeless developer vices that silently rot codebases, break Friday deploys, and haunt every on-call shift. Hover any sin to reveal its antidote.",
    pillPrefix: "Antidote",
    legendPrefix: "These can be overcome with seven heavenly virtues of code:",
    legendItems: ["humility", "charity", "chastity", "gratitude", "temperance", "patience", "diligence"],
  },
  virtues: {
    ribbon: "HEAVENLY",
    main: "VIRTUES",
    desc: "Seven disciplined engineering habits that keep services lean, auditable, and calm in production. Hover any virtue to see the sin it defeats.",
    pillPrefix: "Virtue",
    legendPrefix: "These guard against the seven deadly sins of code:",
    legendItems: ["pride", "greed", "lust", "envy", "gluttony", "wrath", "sloth"],
  },
};

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

// Hand-crafted thin-line skull + thematic motif SVG for 7 Deadly Sins
function buildSinIllustration(sin) {
  const svg = svgEl("svg", {
    viewBox: "0 0 100 100",
    class: "sin-node__art",
    fill: "none",
    "aria-hidden": "true",
  });

  const accent = sin.color;
  const bone = "#e8e6e1";

  const bgGroup = svgEl("g", {
    stroke: accent,
    "stroke-width": "1.35",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });

  if (sin.key === "pride") {
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      const r1 = 33;
      const r2 = i % 2 === 0 ? 48 : 43;
      bgGroup.appendChild(
        svgEl("line", {
          x1: (50 + Math.cos(a) * r1).toFixed(1),
          y1: (50 + Math.sin(a) * r1).toFixed(1),
          x2: (50 + Math.cos(a) * r2).toFixed(1),
          y2: (50 + Math.sin(a) * r2).toFixed(1),
          opacity: i % 2 === 0 ? "0.75" : "0.42",
        })
      );
    }
  } else if (sin.key === "wrath") {
    bgGroup.append(
      svgEl("path", {
        d: "M24 72 C14 58 17 44 24 34 C22 45 27 47 28 38 C29 28 36 22 42 18",
        opacity: "0.85",
      }),
      svgEl("path", {
        d: "M76 72 C86 58 83 44 76 34 C78 45 73 47 72 38 C71 28 64 22 58 18",
        opacity: "0.85",
      }),
      svgEl("path", { d: "M19 60 C11 49 16 36 21 26", opacity: "0.5" }),
      svgEl("path", { d: "M81 60 C89 49 84 36 79 26", opacity: "0.5" })
    );
  } else if (sin.key === "lust") {
    const heart = (x, y, s, rot) =>
      svgEl("path", {
        d: "M0 2 C-4 -3 -10 1 -5 7 L0 12 L5 7 C10 1 4 -3 0 2 Z",
        transform: `translate(${x} ${y}) rotate(${rot}) scale(${s})`,
        opacity: "0.85",
      });
    bgGroup.append(
      heart(21, 22, 0.9, -18),
      heart(78, 25, 0.95, 16),
      heart(72, 11, 0.55, 8)
    );
  } else if (sin.key === "sloth") {
    bgGroup.append(
      svgEl("path", { d: "M16 64 Q50 56 84 66 L78 82 Q50 76 20 80 Z", opacity: "0.8" }),
      svgEl("path", { d: "M10 48 L30 34 M10 62 L28 50 M16 40 Q22 48 16 58", opacity: "0.5" }),
      svgEl("path", { d: "M74 28 L90 44 M78 24 Q82 36 74 44", opacity: "0.5" })
    );
  } else if (sin.key === "gluttony") {
    bgGroup.append(
      svgEl("path", {
        d: "M65 16 H73 V27 L79 38 V76 C79 80 75 82 69 82 C63 82 59 80 59 76 V38 L65 27 Z",
        opacity: "0.85",
      }),
      svgEl("line", { x1: "64", y1: "16", x2: "74", y2: "16" })
    );
  }

  svg.appendChild(bgGroup);

  const tilt =
    sin.key === "sloth"
      ? "translate(49 46) rotate(30) scale(0.86) translate(-50 -50)"
      : sin.key === "gluttony"
        ? "translate(44 52) rotate(-18) scale(0.84) translate(-50 -50)"
        : sin.key === "greed"
          ? "translate(50 53) scale(0.86) translate(-50 -50)"
          : "translate(50 50) scale(0.9) translate(-50 -50)";

  const skull = svgEl("g", {
    transform: tilt,
    stroke: bone,
    "stroke-width": "1.45",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });

  skull.append(
    svgEl("path", {
      d: "M30 48 C28 31 37 21 50 21 C63 21 72 31 70 48 C70 55 66 59 63 63 L61 73 C58 77 42 77 39 73 L37 63 C34 59 30 55 30 48 Z",
      fill: "rgba(9, 10, 14, 0.85)",
    }),
    svgEl("path", { d: "M35 42 Q42 38 47 42 M53 42 Q58 38 65 42", opacity: "0.7" }),
    svgEl("ellipse", { cx: "41", cy: "48", rx: "6.5", ry: "5.8", fill: "#090a0e" }),
    svgEl("ellipse", { cx: "59", cy: "48", rx: "6.5", ry: "5.8", fill: "#090a0e" }),
    svgEl("circle", { cx: "41", cy: "48", r: "2.8", stroke: accent, "stroke-width": "1.4" }),
    svgEl("circle", { cx: "59", cy: "48", r: "2.8", stroke: accent, "stroke-width": "1.4" }),
    svgEl("circle", { cx: "41", cy: "48", r: "0.9", fill: accent, stroke: "none" }),
    svgEl("circle", { cx: "59", cy: "48", r: "0.9", fill: accent, stroke: "none" }),
    svgEl("path", { d: "M50 52 L47 59 H53 Z", fill: "#090a0e" }),
    svgEl("path", { d: "M41 66 H59 M44 64 V71 M48 64 V72 M52 64 V72 M56 64 V71", "stroke-width": "1.15" })
  );

  const fg = svgEl("g", {
    stroke: accent,
    "stroke-width": "1.4",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });

  if (sin.key === "greed") {
    fg.append(
      svgEl("path", { d: "M30 28 L27 14 L38 21 L50 11 L62 21 L73 14 L70 28 Z", fill: "rgba(9,10,14,0.6)" }),
      svgEl("ellipse", { cx: "27", cy: "76", rx: "7", ry: "3", fill: "#090a0e" }),
      svgEl("ellipse", { cx: "27", cy: "72", rx: "7", ry: "3", fill: "#090a0e" }),
      svgEl("ellipse", { cx: "73", cy: "77", rx: "6.5", ry: "2.8", fill: "#090a0e" }),
      svgEl("ellipse", { cx: "66", cy: "81", rx: "6", ry: "2.6", fill: "#090a0e" })
    );
  } else if (sin.key === "lust") {
    fg.append(
      svgEl("path", { d: "M45 69 C45 81 48 86 50 86 C52 86 55 81 55 69", fill: "rgba(236,93,150,0.18)" }),
      svgEl("line", { x1: "50", y1: "71", x2: "50", y2: "82", opacity: "0.7" })
    );
  } else if (sin.key === "envy") {
    fg.append(
      svgEl("line", { x1: "31", y1: "47", x2: "13", y2: "42" }),
      svgEl("line", { x1: "31", y1: "49", x2: "11", y2: "50" }),
      svgEl("line", { x1: "31", y1: "51", x2: "15", y2: "57" })
    );
  } else if (sin.key === "gluttony") {
    const berries = [
      [22, 68],
      [29, 68],
      [25, 74],
      [32, 74],
      [19, 74],
      [26, 80],
    ];
    for (const [bx, by] of berries) {
      fg.appendChild(svgEl("circle", { cx: bx, cy: by, r: "3.4", fill: "#090a0e" }));
    }
  }

  svg.append(skull, fg);
  return svg;
}

// Hand-crafted celestial sacred-geometry emblems for 7 Heavenly Virtues
function buildVirtueIllustration(virtue) {
  const svg = svgEl("svg", {
    viewBox: "0 0 100 100",
    class: "sin-node__art",
    fill: "none",
    "aria-hidden": "true",
  });

  const accent = virtue.color;
  const ivory = "#f4f1ea";

  // Subtle celestial halo ring shared across all virtues
  const halo = svgEl("g", {
    stroke: accent,
    "stroke-width": "1",
    opacity: "0.42",
  });
  halo.appendChild(svgEl("circle", { cx: "50", cy: "50", r: "40", "stroke-dasharray": "2 4" }));
  svg.appendChild(halo);

  const main = svgEl("g", {
    stroke: ivory,
    "stroke-width": "1.45",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
  const acc = svgEl("g", {
    stroke: accent,
    "stroke-width": "1.45",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });

  if (virtue.key === "humility") {
    // Precision balance scales + radiant halo & verified check
    acc.append(
      svgEl("ellipse", { cx: "50", cy: "22", rx: "14", ry: "4" }),
      svgEl("path", { d: "M45 36 L49 40 L57 31" })
    );
    main.append(
      svgEl("line", { x1: "50", y1: "26", x2: "50", y2: "76" }),
      svgEl("path", { d: "M34 76 H66 M40 80 H60" }),
      svgEl("path", { d: "M24 44 H76" }),
      svgEl("path", { d: "M24 44 L18 60 H30 Z M18 60 Q24 67 30 60" }),
      svgEl("path", { d: "M76 44 L70 60 H82 Z M70 60 Q76 67 82 60" })
    );
  } else if (virtue.key === "charity") {
    // Open illuminated codex (clean docs) with radiant light rays
    acc.append(
      svgEl("line", { x1: "50", y1: "16", x2: "50", y2: "26" }),
      svgEl("line", { x1: "35", y1: "21", x2: "41", y2: "29" }),
      svgEl("line", { x1: "65", y1: "21", x2: "59", y2: "29" }),
      svgEl("line", { x1: "26", y1: "47", x2: "42", y2: "49" }),
      svgEl("line", { x1: "26", y1: "55", x2: "42", y2: "57" }),
      svgEl("line", { x1: "58", y1: "49", x2: "74", y2: "47" }),
      svgEl("line", { x1: "58", y1: "57", x2: "74", y2: "55" })
    );
    main.append(
      svgEl("path", { d: "M50 38 C42 33 28 34 20 38 V72 C28 68 42 68 50 74 C58 68 72 68 80 72 V38 C72 34 58 33 50 38 Z", fill: "rgba(9,10,14,0.65)" }),
      svgEl("line", { x1: "50", y1: "38", x2: "50", y2: "74" })
    );
  } else if (virtue.key === "chastity") {
    // Sacred diamond crystal + steadfast inner compass star
    acc.append(
      svgEl("path", { d: "M50 28 L55 45 L72 50 L55 55 L50 72 L45 55 L28 50 L45 45 Z", fill: "rgba(167,139,250,0.12)" }),
      svgEl("circle", { cx: "50", cy: "50", r: "3.2", fill: accent })
    );
    main.append(
      svgEl("polygon", { points: "50,15 79,50 50,85 21,50" }),
      svgEl("polygon", { points: "50,23 71,50 50,77 29,50", opacity: "0.55" })
    );
  } else if (virtue.key === "gratitude") {
    // Botanical laurel wreath + guiding 4-point star
    acc.append(
      svgEl("path", { d: "M50 26 L54 44 L70 48 L54 52 L50 68 L46 52 L30 48 L46 44 Z", fill: "rgba(52,211,153,0.12)" }),
      svgEl("circle", { cx: "50", cy: "48", r: "2.5", fill: accent })
    );
    main.append(
      svgEl("path", { d: "M42 78 C24 72 18 52 24 32 C26 26 30 22 35 19" }),
      svgEl("path", { d: "M58 78 C76 72 82 52 76 32 C74 26 70 22 65 19" }),
      svgEl("path", { d: "M24 38 L17 34 M22 48 L15 47 M25 59 L18 61 M31 69 L26 73" }),
      svgEl("path", { d: "M76 38 L83 34 M78 48 L85 47 M75 59 L82 61 M69 69 L74 73" }),
      svgEl("path", { d: "M43 79 Q50 83 57 79" })
    );
  } else if (virtue.key === "temperance") {
    // Celestial hourglass (lean & measured)
    acc.append(
      svgEl("path", { d: "M38 33 H62 L50 48 Z", fill: "rgba(240,165,58,0.16)" }),
      svgEl("path", { d: "M50 52 L60 72 H40 Z", fill: "rgba(240,165,58,0.22)" }),
      svgEl("line", { x1: "50", y1: "48", x2: "50", y2: "64", "stroke-dasharray": "1.5 3" })
    );
    main.append(
      svgEl("line", { x1: "30", y1: "22", x2: "70", y2: "22" }),
      svgEl("line", { x1: "30", y1: "78", x2: "70", y2: "78" }),
      svgEl("path", { d: "M34 22 C34 38 45 46 47 50 C45 54 34 62 34 78" }),
      svgEl("path", { d: "M66 22 C66 38 55 46 53 50 C55 54 66 62 66 78" })
    );
  } else if (virtue.key === "patience") {
    // Steadfast anchor + calm horizon wave
    acc.append(
      svgEl("circle", { cx: "50", cy: "24", r: "5" }),
      svgEl("path", { d: "M20 78 Q30 73 40 78 T60 78 T80 78" })
    );
    main.append(
      svgEl("line", { x1: "50", y1: "29", x2: "50", y2: "72" }),
      svgEl("line", { x1: "36", y1: "40", x2: "64", y2: "40" }),
      svgEl("path", { d: "M28 54 C28 67 38 73 50 73 C62 73 72 67 72 54" }),
      svgEl("path", { d: "M24 57 L28 52 L33 56 M67 56 L72 52 L76 57" })
    );
  } else if (virtue.key === "diligence") {
    // Fortified vault shield + glowing keyhole
    acc.append(
      svgEl("circle", { cx: "50", cy: "46", r: "6.5" }),
      svgEl("path", { d: "M47.5 52 L46 64 H54 L52.5 52" }),
      svgEl("circle", { cx: "50", cy: "46", r: "2", fill: accent })
    );
    main.append(
      svgEl("path", { d: "M50 18 L76 28 V49 C76 66 64 76 50 83 C36 76 24 66 24 49 V28 Z", fill: "rgba(9,10,14,0.65)" }),
      svgEl("path", { d: "M50 24 L70 32 V49 C70 62 61 70 50 76 C39 70 30 62 30 49 V32 Z", opacity: "0.45" })
    );
  }

  svg.append(main, acc);
  return svg;
}

let sinsResizeObserver = null;
let activeMode = "3d";
let switchTimer = 0;

function getItems() {
  return activeMode === "virtues" ? VIRTUES : SINS;
}

export function drawSinsRing() {
  const stage = document.getElementById("sins-stage");
  const svg = document.getElementById("sins-ring-svg");
  const nodesWrap = document.getElementById("sins-nodes");
  if (!stage || !svg || !nodesWrap) return;

  const box = stage.getBoundingClientRect();
  if (box.width < 10 || box.height < 10) return;

  const isMobile = window.innerWidth <= 760;
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  svg.replaceChildren();

  const cards = Array.from(nodesWrap.querySelectorAll(".sin-node"));
  if (cards.length === 0) return;

  if (isMobile) {
    cards.forEach((c) => {
      c.style.left = "";
      c.style.top = "";
    });
    return;
  }

  // Regular 7-vertex heptagon centered in .sins-stage
  const cx = box.width / 2;
  const cy = box.height / 2 - 14;
  const rx = Math.min(box.width * 0.37, 268);
  const ry = Math.min(box.height * 0.37, 232);
  const circleRadius = Math.min(52, Math.max(40, box.width * 0.068));
  stage.style.setProperty("--sin-circle", `${Math.round(circleRadius * 2)}px`);

  const BADGE_ANGLES = [-90, -12, 0, 12, 168, 180, 192];
  const items = getItems();
  const centers = [];

  cards.forEach((card, i) => {
    const angleDeg = -90 + (i * 360) / 7;
    const rad = (angleDeg * Math.PI) / 180;
    const px = cx + rx * Math.cos(rad);
    const py = cy + ry * Math.sin(rad);

    card.style.left = `${px.toFixed(1)}px`;
    card.style.top = `${py.toFixed(1)}px`;

    const badge = card.querySelector(".sin-node__badge");
    if (badge) {
      const bRad = ((BADGE_ANGLES[i] ?? angleDeg) * Math.PI) / 180;
      const badgeR = circleRadius + 15;
      const bx = Math.cos(bRad) * badgeR;
      const by = Math.sin(bRad) * badgeR;
      badge.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px)`;
    }

    centers.push({ x: px, y: py, color: items[i]?.color || "#f0a53a" });
  });

  // Draw double parallel heptagon connector bars between adjacent medallions
  for (let i = 0; i < centers.length; i++) {
    const a = centers[i];
    const b = centers[(i + 1) % centers.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const nx = -uy;
    const ny = ux;

    const pad = circleRadius + 2;
    const x1 = a.x + ux * pad;
    const y1 = a.y + uy * pad;
    const x2 = b.x - ux * pad;
    const y2 = b.y - uy * pad;

    const g = svgEl("g", {
      class: "sins-edge",
      "data-from": String(i),
      "data-to": String((i + 1) % centers.length),
    });
    g.style.setProperty("--edge-delay", `${(0.12 + i * 0.08).toFixed(2)}s`);

    for (const offset of [-4, 4]) {
      g.appendChild(
        svgEl("line", {
          x1: (x1 + nx * offset).toFixed(1),
          y1: (y1 + ny * offset).toFixed(1),
          x2: (x2 + nx * offset).toFixed(1),
          y2: (y2 + ny * offset).toFixed(1),
          pathLength: "1",
          class: "sins-edge__bar",
        })
      );
    }

    svg.appendChild(g);
  }
}

export function initSinsView() {
  const stage = document.getElementById("sins-stage");
  const stage3d = document.getElementById("sins-3d-stage");
  const canvasWrap = document.getElementById("sins-3d-canvas-wrap");
  const infoWrap = document.getElementById("sins-3d-info");
  const caption3d = document.getElementById("sins-3d-caption");
  const sub3d = document.getElementById("sins-3d-sub");
  const desc3d = document.getElementById("sins-3d-desc");
  const antidote3d = document.getElementById("sins-3d-antidote");
  const relicCanvas = document.getElementById("sin-relic-canvas");
  if (!stage || !stage3d) return;

  const relicEngine = createRelicEngine(relicCanvas, stage3d);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const AUTO_INTERVAL_MS = 5000;

  let currentIdx = 0;
  let slideTimer = 0;
  let autoTimer = 0;
  let inViewport = true;

  const applySlideContent = (idx) => {
    const sin = SINS[idx];
    const relicName = relicEngine ? relicEngine.setRelic(sin.key, sin.color) : sin.key.toUpperCase();
    stage.style.setProperty("--active-sin-color", sin.color);
    if (caption3d) caption3d.textContent = `0${sin.num} · ${sin.title.toUpperCase()} — ${relicName}`;
    if (sub3d) sub3d.textContent = sin.sub;
    if (desc3d) desc3d.textContent = sin.detail;
    if (antidote3d) antidote3d.textContent = `Antidote (${sin.num}) · ${sin.counter}`;
  };

  const clearSlideClasses = (el) => {
    if (!el) return;
    el.classList.remove("is-out-left", "is-out-right", "is-enter-left", "is-enter-right");
  };

  const goToSlide = (targetIdx, dir = 1) => {
    const nextIdx = ((targetIdx % SINS.length) + SINS.length) % SINS.length;
    currentIdx = nextIdx;
    if (reducedMotion || !canvasWrap || !infoWrap) {
      applySlideContent(nextIdx);
      return;
    }

    clearTimeout(slideTimer);
    const outCls = dir >= 0 ? "is-out-left" : "is-out-right";
    const enterCls = dir >= 0 ? "is-enter-right" : "is-enter-left";

    clearSlideClasses(canvasWrap);
    clearSlideClasses(infoWrap);
    canvasWrap.classList.add(outCls);
    infoWrap.classList.add(outCls);

    slideTimer = setTimeout(() => {
      applySlideContent(nextIdx);
      clearSlideClasses(canvasWrap);
      clearSlideClasses(infoWrap);
      canvasWrap.classList.add(enterCls);
      infoWrap.classList.add(enterCls);
      void canvasWrap.offsetWidth;
      requestAnimationFrame(() => {
        clearSlideClasses(canvasWrap);
        clearSlideClasses(infoWrap);
      });
    }, 360);
  };

  const stopAuto = () => {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = 0;
    }
  };

  const startAuto = () => {
    if (reducedMotion || autoTimer || !inViewport || document.hidden) return;
    autoTimer = setInterval(() => {
      goToSlide(currentIdx + 1, 1);
    }, AUTO_INTERVAL_MS);
  };

  if (typeof IntersectionObserver !== "undefined") {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inViewport = entry.isIntersecting;
          if (inViewport) startAuto();
          else stopAuto();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(stage);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAuto();
    else startAuto();
  });

  if (relicEngine) relicEngine.setActive(true);
  applySlideContent(0);
  startAuto();
}
