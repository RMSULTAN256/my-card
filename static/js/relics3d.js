// 7 Deadly Sins 3D Neon Relic Engine (Pure Canvas 2D Painter's Algorithm, zero libraries)

const W = 210;
const H = 144;
const CY = 78;
const S = 50;
const LIGHT = [-0.4, 0.7, -0.6];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function hexToRgb(hex) {
  const clean = (hex || "#f0a53a").replace("#", "");
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  if (Number.isNaN(n)) return [240, 165, 58];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Helper: extrude a 2D closed polygon along Z with front/back faces & bevelled side quads
function extrudePolygon(pts2d, halfDepth, centerZ = 0, ridgeZ = 0) {
  const polys = [];
  const n = pts2d.length;
  const front = pts2d.map(([x, y]) => [x, y, centerZ + halfDepth]);
  const back = pts2d.map(([x, y]) => [x, y, centerZ - halfDepth]);

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    polys.push([front[i], front[j], back[j], back[i]]);
  }

  if (ridgeZ > 0) {
    let cx = 0;
    let cy = 0;
    for (const [x, y] of pts2d) {
      cx += x;
      cy += y;
    }
    cx /= n;
    cy /= n;
    const fTip = [cx, cy, centerZ + halfDepth + ridgeZ];
    const bTip = [cx, cy, centerZ - halfDepth - ridgeZ];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      polys.push([front[i], front[j], fTip]);
      polys.push([back[j], back[i], bTip]);
    }
  } else {
    polys.push(front);
    polys.push([...back].reverse());
  }
  return polys;
}

// Helper: lathe-revolve a 2D profile [r, y] around Y axis
function latheProfile(profile, segs) {
  const polys = [];
  for (let s = 0; s < segs; s++) {
    const a = (s * Math.PI * 2) / segs;
    const b = ((s + 1) * Math.PI * 2) / segs;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cb = Math.cos(b);
    const sb = Math.sin(b);
    for (let i = 0; i < profile.length - 1; i++) {
      const [r1, y1] = profile[i];
      const [r2, y2] = profile[i + 1];
      if (r1 < 0.001 && r2 < 0.001) continue;
      polys.push([
        [r1 * ca, y1, r1 * sa],
        [r1 * cb, y1, r1 * sb],
        [r2 * cb, y2, r2 * sb],
        [r2 * ca, y2, r2 * sa],
      ]);
    }
  }
  return polys;
}

// 1. PRIDE: 5-Point 3D Crown
function buildCrown() {
  const N = 5;
  const M = 2 * N;
  const R = 0.96;
  const Ri = 0.86;
  const HT = 0.92;
  const HV = 0.4;
  const HB = 0.19;
  const P = (r, y, a) => [r * Math.cos(a), y - 0.46, r * Math.sin(a)];
  const polys = [];
  const gems = [];
  for (let k = 0; k < M; k++) {
    const k1 = (k + 1) % M;
    const a = (k * Math.PI) / N;
    const b = (k1 * Math.PI) / N;
    const ha = k % 2 === 1 ? HV : HT;
    const hb = k1 % 2 === 1 ? HV : HT;
    polys.push([P(R, 0, a), P(R, 0, b), P(R, HB, b), P(R, HB, a)]);
    polys.push([P(R, HB, a), P(R, HB, b), P(R, hb, b), P(R, ha, a)]);
    polys.push([P(Ri, 0, a), P(Ri, 0, b), P(Ri, hb, b), P(Ri, ha, a)]);
    polys.push([P(R, ha, a), P(R, hb, b), P(Ri, hb, b), P(Ri, ha, a)]);
    polys.push([P(R, 0, a), P(R, 0, b), P(Ri, 0, b), P(Ri, 0, a)]);
    if (k % 2 === 0) gems.push(P(R * 0.95, ha + 0.04, a));
  }
  return { polys, gems, speed: 0.9, pulseScale: 0 };
}

// 2. GREED: 3D Faceted Gold Coin + 2 Mini Orbiting Gold Coins
function buildGoldCoin() {
  const polys = [];
  const gems = [];
  const segs = 16;
  const R = 0.86;
  const Ri = 0.66;
  const D = 0.14;

  // Main thick gold coin rim + front/back inner faces
  for (let i = 0; i < segs; i++) {
    const a = (i * Math.PI * 2) / segs;
    const b = ((i + 1) * Math.PI * 2) / segs;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const cb = Math.cos(b);
    const sb = Math.sin(b);

    // Milled cylindrical edge
    polys.push([
      [R * ca, R * sa, D],
      [R * cb, R * sb, D],
      [R * cb, R * sb, -D],
      [R * ca, R * sa, -D],
    ]);
    // Outer bezel ring (front & back)
    polys.push([
      [R * ca, R * sa, D],
      [R * cb, R * sb, D],
      [Ri * cb, Ri * sb, D * 0.72],
      [Ri * ca, Ri * sa, D * 0.72],
    ]);
    polys.push([
      [R * cb, R * sb, -D],
      [R * ca, R * sa, -D],
      [Ri * ca, Ri * sa, -D * 0.72],
      [Ri * cb, Ri * sb, -D * 0.72],
    ]);
    // Inner face fan wedges
    polys.push([
      [Ri * ca, Ri * sa, D * 0.72],
      [Ri * cb, Ri * sb, D * 0.72],
      [0, 0, D * 0.72],
    ]);
    polys.push([
      [Ri * cb, Ri * sb, -D * 0.72],
      [Ri * ca, Ri * sa, -D * 0.72],
      [0, 0, -D * 0.72],
    ]);
  }

  // Embossed center diamond emblem on both sides of the coin
  const eR = 0.36;
  const eZ = D + 0.05;
  for (const sign of [1, -1]) {
    const z0 = sign * D * 0.76;
    const z1 = sign * eZ;
    const pts = [
      [0, eR, z0],
      [eR * 0.72, 0, z0],
      [0, -eR, z0],
      [-eR * 0.72, 0, z0],
    ];
    const peak = [0, 0, z1];
    for (let i = 0; i < 4; i++) {
      polys.push([pts[i], pts[(i + 1) % 4], peak]);
    }
    gems.push([0, 0, sign * (eZ + 0.03)]);
  }

  // Two small angled satellite gold coins
  const addMiniCoin = (ox, oy, oz, r) => {
    const mSegs = 8;
    const md = 0.055;
    for (let i = 0; i < mSegs; i++) {
      const a = (i * Math.PI * 2) / mSegs;
      const b = ((i + 1) * Math.PI * 2) / mSegs;
      polys.push([
        [ox + r * Math.cos(a), oy + md, oz + r * Math.sin(a)],
        [ox + r * Math.cos(b), oy + md, oz + r * Math.sin(b)],
        [ox + r * Math.cos(b), oy - md, oz + r * Math.sin(b)],
        [ox + r * Math.cos(a), oy - md, oz + r * Math.sin(a)],
      ]);
    }
    gems.push([ox, oy + md + 0.03, oz]);
  };
  addMiniCoin(1.12, -0.42, 0.25, 0.22);
  addMiniCoin(-1.08, 0.38, -0.22, 0.2);

  return { polys, gems, speed: 1.05, pulseScale: 0 };
}

// 3. LUST: 3D Low-Poly Faceted Heart
function buildHeart() {
  const pts2d = [
    [0, 0.32],
    [0.26, 0.68],
    [0.64, 0.7],
    [0.88, 0.4],
    [0.82, -0.02],
    [0.46, -0.44],
    [0, -0.82],
    [-0.46, -0.44],
    [-0.82, -0.02],
    [-0.88, 0.4],
    [-0.64, 0.7],
    [-0.26, 0.68],
  ];
  const polys = extrudePolygon(pts2d, 0.16, 0, 0.28);
  const gems = [
    [0, 0.04, 0.46],
    [0, 0.04, -0.46],
    [0, -0.84, 0],
  ];
  return { polys, gems, speed: 0.85, pulseScale: 0.055 };
}

// 4. ENVY: 3D All-Seeing Prism Eye
function buildPrismEye() {
  const polys = [];
  const gems = [];
  const outer = [
    [-1.12, 0],
    [-0.62, 0.46],
    [0, 0.62],
    [0.62, 0.46],
    [1.12, 0],
    [0.62, -0.46],
    [0, -0.62],
    [-0.62, -0.46],
  ];
  const inner = outer.map(([x, y]) => [x * 0.66, y * 0.64]);
  const D = 0.16;

  // Hollow almond eye frame
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const [ox1, oy1] = outer[i];
    const [ox2, oy2] = outer[j];
    const [ix1, iy1] = inner[i];
    const [ix2, iy2] = inner[j];
    polys.push([[ox1, oy1, D], [ox2, oy2, D], [ox2, oy2, -D], [ox1, oy1, -D]]);
    polys.push([[ox1, oy1, D], [ox2, oy2, D], [ix2, iy2, D * 0.8], [ix1, iy1, D * 0.8]]);
    polys.push([[ox2, oy2, -D], [ox1, oy1, -D], [ix1, iy1, -D * 0.8], [ix2, iy2, -D * 0.8]]);
    polys.push([[ix1, iy1, D * 0.8], [ix2, iy2, D * 0.8], [ix2, iy2, -D * 0.8], [ix1, iy1, -D * 0.8]]);
  }

  // Floating emerald octahedron pupil in the center
  const pr = 0.28;
  const top = [0, pr * 1.25, 0];
  const bot = [0, -pr * 1.25, 0];
  const ring = [
    [pr, 0, 0],
    [0, 0, pr],
    [-pr, 0, 0],
    [0, 0, -pr],
  ];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    polys.push([ring[i], ring[j], top]);
    polys.push([ring[j], ring[i], bot]);
  }
  gems.push([0, 0, pr + 0.05], [0, 0, -pr - 0.05], [-1.14, 0, 0], [1.14, 0, 0]);
  return { polys, gems, speed: 0.78, pulseScale: 0 };
}

// 5. GLUTTONY: 3D Faceted Chalice / Goblet
function buildChalice() {
  const profile = [
    [0.56, -0.86],
    [0.54, -0.76],
    [0.18, -0.66],
    [0.13, -0.18],
    [0.24, -0.08],
    [0.15, 0.02],
    [0.64, 0.24],
    [0.78, 0.78],
    [0.68, 0.78],
    [0.54, 0.3],
  ];
  const polys = latheProfile(profile, 10);
  const gems = [];
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    gems.push([0.74 * Math.cos(a), 0.8, 0.74 * Math.sin(a)]);
  }
  return { polys, gems, speed: 0.9, pulseScale: 0 };
}

// 6. WRATH: 3D Twin Sweeping Demon Horns
function buildHorns() {
  const polys = [];
  const gems = [];

  const addHorn = (side) => {
    const rings = [
      { cx: side * 0.28, cy: -0.62, cz: 0, rx: 0.24, rz: 0.22 },
      { cx: side * 0.62, cy: -0.34, cz: 0.06, rx: 0.2, rz: 0.18 },
      { cx: side * 0.84, cy: 0.08, cz: 0.04, rx: 0.15, rz: 0.14 },
      { cx: side * 0.76, cy: 0.52, cz: -0.06, rx: 0.09, rz: 0.09 },
      { cx: side * 0.52, cy: 0.88, cz: -0.14, rx: 0.02, rz: 0.02 },
    ];
    const segs = 6;
    for (let r = 0; r < rings.length - 1; r++) {
      const a = rings[r];
      const b = rings[r + 1];
      for (let s = 0; s < segs; s++) {
        const t1 = (s * Math.PI * 2) / segs;
        const t2 = ((s + 1) * Math.PI * 2) / segs;
        const p1 = [a.cx + Math.cos(t1) * a.rx, a.cy, a.cz + Math.sin(t1) * a.rz];
        const p2 = [a.cx + Math.cos(t2) * a.rx, a.cy, a.cz + Math.sin(t2) * a.rz];
        const p3 = [b.cx + Math.cos(t2) * b.rx, b.cy, b.cz + Math.sin(t2) * b.rz];
        const p4 = [b.cx + Math.cos(t1) * b.rx, b.cy, b.cz + Math.sin(t1) * b.rz];
        polys.push([p1, p2, p3, p4]);
      }
    }
    gems.push([side * 0.52, 0.9, -0.14]);
  };

  addHorn(-1);
  addHorn(1);
  // Central brow ember shard
  const shard = extrudePolygon(
    [
      [0, -0.22],
      [0.18, -0.52],
      [0, -0.78],
      [-0.18, -0.52],
    ],
    0.08,
    0.04,
    0.08
  );
  polys.push(...shard);
  gems.push([0, -0.5, 0.2]);

  return { polys, gems, speed: 1.0, pulseScale: 0 };
}

// 7. SLOTH: 3D Tilted Faceted Crescent Moon (slow drowsy spin)
function buildCrescent() {
  const outer = [];
  const inner = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const a = -2.25 + (i / steps) * 4.5;
    outer.push([Math.cos(a) * 0.86 - 0.08, Math.sin(a) * 0.86]);
  }
  for (let i = steps; i >= 0; i--) {
    const a = -2.0 + (i / steps) * 4.0;
    inner.push([Math.cos(a) * 0.62 + 0.22, Math.sin(a) * 0.62]);
  }
  const pts2d = [...outer, ...inner];
  const polys = extrudePolygon(pts2d, 0.13, 0, 0);
  const gems = [
    [0.52, 0.42, 0],
    [0.72, 0.14, 0.08],
    [0.36, -0.22, -0.08],
  ];
  return { polys, gems, speed: 0.38, pulseScale: 0 };
}

const RELIC_BUILDERS = {
  pride: { name: "CROWN", build: buildCrown },
  greed: { name: "GOLD COIN", build: buildGoldCoin },
  lust: { name: "HEART", build: buildHeart },
  envy: { name: "PRISM EYE", build: buildPrismEye },
  gluttony: { name: "CHALICE", build: buildChalice },
  wrath: { name: "TWIN HORNS", build: buildHorns },
  sloth: { name: "CRESCENT", build: buildCrescent },
};

function spawnSpark(randomLife = false) {
  return {
    x: W / 2 + (Math.random() - 0.5) * 86,
    y: CY + 12 + Math.random() * 20,
    vy: 11 + Math.random() * 18,
    phase: Math.random() * Math.PI * 2,
    life: randomLife ? Math.random() : 0,
  };
}

export function createRelicEngine(canvasEl, wrapEl) {
  if (!canvasEl || !wrapEl) return null;
  const ctx = canvasEl.getContext("2d");
  if (!ctx) return null;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sparks = Array.from({ length: 14 }, () => spawnSpark(true));
  const modelCache = new Map();

  let dpr = Math.min(2, window.devicePixelRatio || 1);
  const syncSize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvasEl.width = Math.round(W * dpr);
    canvasEl.height = Math.round(H * dpr);
  };
  syncSize();

  let currentKey = "pride";
  let currentColor = [183, 124, 255];
  let currentModel = null;

  let active = false;
  let inViewport = true;
  let rafId = 0;
  let lastTime = 0;
  let t = 0;
  let theta = reducedMotion ? 0.55 : 0;
  let boost = 0;
  let hop = 0;
  let hopV = 0;

  let tx = 0;
  let ty = 0;
  let kx = 0;
  let ky = 0;

  let dragging = false;
  let dragId = null;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let downTime = 0;
  let movedDist = 0;

  function loadRelic(key, hexColor) {
    const spec = RELIC_BUILDERS[key] || RELIC_BUILDERS.pride;
    currentKey = key;
    currentColor = hexToRgb(hexColor);
    if (!modelCache.has(key)) {
      modelCache.set(key, spec.build());
    }
    currentModel = modelCache.get(key);
    // Small celebratory hop + spin when switching relics
    if (!reducedMotion && active) {
      hopV = 120;
      boost = 5.5;
    }
    if (reducedMotion && active) {
      renderFrame(false);
    }
    return spec.name;
  }

  function projectPoint(pt, cosT, sinT, cosP, sinP, cosR, sinR, sc, bob, up) {
    const [x, y, z] = pt;
    const x0 = x * cosT + z * sinT;
    const z0 = -x * sinT + z * cosT;
    const y0 = y * cosP - z0 * sinP;
    const z1 = y * sinP + z0 * cosP;
    const p = 7 / (7 + z1);
    const xr = x0 * cosR - y0 * sinR;
    const yr = x0 * sinR + y0 * cosR;
    return {
      tx: x0,
      ty: y0,
      tz: z1,
      sx: W / 2 + xr * sc * p,
      sy: CY - yr * sc * p + bob - up,
    };
  }

  function renderFrame(drawSparks) {
    if (!currentModel) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const [cr, cg, cb] = currentColor;
    const pulse =
      currentModel.pulseScale && !reducedMotion
        ? 1 + Math.sin(t * 3.4) * currentModel.pulseScale
        : 1;
    const sc = S * pulse;
    const up = hop;
    const bob = reducedMotion ? 0 : Math.sin(t * 1.6) * 2.8;
    const phi = -0.32 - ky * 0.36 + (reducedMotion ? 0 : Math.sin(t * 0.85) * 0.04);
    const rl = -kx * 0.28 + (currentKey === "sloth" ? 0.22 : 0);

    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);
    const cosR = Math.cos(rl);
    const sinR = Math.sin(rl);

    const items = [];
    let zmin = Infinity;
    let zmax = -Infinity;

    for (let i = 0; i < currentModel.polys.length; i++) {
      const poly = currentModel.polys[i];
      const pts = poly.map((pt) =>
        projectPoint(pt, cosT, sinT, cosP, sinP, cosR, sinR, sc, bob, up)
      );
      let zSum = 0;
      for (let k = 0; k < pts.length; k++) zSum += pts[k].tz;
      const zAvg = zSum / pts.length;
      if (zAvg < zmin) zmin = zAvg;
      if (zAvg > zmax) zmax = zAvg;
      items.push({ type: "poly", pts, z: zAvg });
    }

    for (let i = 0; i < currentModel.gems.length; i++) {
      const gp = projectPoint(currentModel.gems[i], cosT, sinT, cosP, sinP, cosR, sinR, sc, bob, up);
      if (gp.tz < zmin) zmin = gp.tz;
      if (gp.tz > zmax) zmax = gp.tz;
      items.push({ type: "gem", pt: gp, z: gp.tz });
    }

    items.sort((a, b) => b.z - a.z);
    const zSpan = zmax - zmin || 1;

    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const depth = clamp((item.z - zmin) / zSpan, 0, 1);

      if (item.type === "poly") {
        const pts = item.pts;
        const p0 = pts[0];
        const p1 = pts[1];
        const p2 = pts[2];
        const ux = p1.tx - p0.tx;
        const uy = p1.ty - p0.ty;
        const uz = p1.tz - p0.tz;
        const vx = p2.tx - p0.tx;
        const vy = p2.ty - p0.ty;
        const vz = p2.tz - p0.tz;
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const l = Math.abs(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / nLen / 0.93;
        const c = Math.round(8 + l * 18);

        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].sx, pts[k].sy);
        ctx.closePath();

        ctx.shadowBlur = 0;
        ctx.fillStyle = `rgb(${c}, ${c}, ${c + 4})`;
        ctx.fill();

        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(1 - depth * 0.48).toFixed(3)})`;
        ctx.lineWidth = 1.45;
        ctx.shadowColor = `rgba(${cr}, ${cg}, ${cb}, 0.9)`;
        ctx.shadowBlur = 8;
        ctx.stroke();
      } else {
        const rad = Math.max(0.6, 2.2 - depth * 0.55);
        ctx.beginPath();
        ctx.arc(item.pt.sx, item.pt.sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = "#fff3dc";
        ctx.shadowColor = `rgba(${cr}, ${cg}, ${cb}, 0.95)`;
        ctx.shadowBlur = 11;
        ctx.fill();
      }
    }

    if (drawSparks) {
      ctx.save();
      ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
      ctx.shadowColor = `rgba(${cr}, ${cg}, ${cb}, 0.95)`;
      ctx.shadowBlur = 6;
      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        const alpha = Math.sin(Math.min(1, sp.life) * Math.PI) * 0.85;
        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sp.x + Math.sin(t * 2 + sp.phase) * 4.5, sp.y - up, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function step(now) {
    rafId = 0;
    if (!active || !inViewport || document.hidden) return;
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    t += dt;

    const baseSpeed = currentModel?.speed ?? 0.9;
    theta += (baseSpeed + boost) * dt;
    if (!dragging) boost *= Math.exp(-dt * 2.5);

    const a = 1 - Math.exp(-dt * 6);
    kx += (tx - kx) * a;
    ky += (ty - ky) * a;

    hopV += (-hop * 140 - hopV * 9) * dt;
    hop += hopV * dt;

    for (let i = 0; i < sparks.length; i++) {
      const sp = sparks[i];
      sp.y -= sp.vy * dt;
      sp.life += dt * 0.48;
      if (sp.life >= 1) sparks[i] = spawnSpark(false);
    }

    renderFrame(true);
    rafId = requestAnimationFrame(step);
  }

  function startLoop() {
    if (reducedMotion) {
      if (active) renderFrame(false);
      return;
    }
    if (rafId || !active || !inViewport || document.hidden) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(step);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // Interactive cursor tilt, drag to spin, click to hop
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!active || dragging) return;
      const rect = canvasEl.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2 + 24);
      const d = Math.hypot(dx, dy);
      if (d > 160) {
        tx = 0;
        ty = 0;
      } else {
        const f = Math.min(1, (1 - d / 160) * 3);
        tx = clamp(dx / 110, -1, 1) * f;
        ty = clamp(dy / 110, -1, 1) * f;
      }
    },
    { passive: true }
  );

  canvasEl.addEventListener("pointerdown", (e) => {
    if (!active) return;
    dragging = true;
    dragId = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
    lastX = e.clientX;
    downTime = performance.now();
    movedDist = 0;
    try {
      canvasEl.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  });

  canvasEl.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== dragId) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY));
    theta += dx * 0.016;
    boost = clamp(dx * 0.9, -14, 14);
  });

  const endDrag = (e) => {
    if (!dragging || e.pointerId !== dragId) return;
    dragging = false;
    dragId = null;
    try {
      canvasEl.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (movedDist < 5 && performance.now() - downTime < 350) {
      hopV = 185;
      boost = 8.5;
    }
  };
  canvasEl.addEventListener("pointerup", endDrag);
  canvasEl.addEventListener("pointercancel", endDrag);

  if (typeof IntersectionObserver !== "undefined") {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inViewport = entry.isIntersecting;
          if (inViewport) startLoop();
          else stopLoop();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(canvasEl);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  window.addEventListener("resize", syncSize, { passive: true });

  return {
    setRelic(key, hexColor) {
      return loadRelic(key, hexColor);
    },
    setActive(on) {
      active = Boolean(on);
      if (active) startLoop();
      else stopLoop();
    },
  };
}
