// Mahkota 3D neon interaktif (Canvas 2D murni, tanpa library)

const W = 220;
const H = 150;
const CY = 84;
const S = 52;
const ZONE = 150;

// Konstanta model mahkota 3D
const N = 5;
const M = 2 * N;
const R = 1;
const Ri = 0.9;
const HT = 0.95;
const HV = 0.42;
const HB = 0.2;

const LIGHT = [-0.4, 0.7, -0.6];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Titik 3D model dipusatkan secara vertikal (y - 0.475)
function P(r, y, a) {
  return [r * Math.cos(a), y - 0.475, r * Math.sin(a)];
}

// Bangun poligon dan permata mahkota
function buildCrownModel() {
  const polys = [];
  const gems = [];

  for (let k = 0; k < M; k++) {
    const k1 = (k + 1) % M;
    const a = (k * Math.PI) / N;
    const b = (k1 * Math.PI) / N;
    const ha = k % 2 === 1 ? HV : HT;
    const hb = k1 % 2 === 1 ? HV : HT;

    // 1. pita bawah luar
    polys.push([P(R, 0, a), P(R, 0, b), P(R, HB, b), P(R, HB, a)]);
    // 2. dinding luar atas
    polys.push([P(R, HB, a), P(R, HB, b), P(R, hb, b), P(R, ha, a)]);
    // 3. dinding dalam
    polys.push([P(Ri, 0, a), P(Ri, 0, b), P(Ri, hb, b), P(Ri, ha, a)]);
    // 4. tepi atas
    polys.push([P(R, ha, a), P(R, hb, b), P(Ri, hb, b), P(Ri, ha, a)]);
    // 5. alas
    polys.push([P(R, 0, a), P(R, 0, b), P(Ri, 0, b), P(Ri, 0, a)]);

    // Permata pada ujung genap
    if (k % 2 === 0) {
      gems.push(P(R * 0.95, ha + 0.03, a));
    }
  }

  return { polys, gems };
}

function spawnSpark(randomLife = false) {
  return {
    x: W / 2 + (Math.random() - 0.5) * 90,
    y: CY + 10 + Math.random() * 20,
    vy: 12 + Math.random() * 20,
    phase: Math.random() * Math.PI * 2,
    life: randomLife ? Math.random() : 0,
  };
}

export function initCrown() {
  const canvas = document.getElementById("crown");
  const wrap = canvas?.closest(".crownwrap");
  if (!canvas || !wrap) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { polys, gems } = buildCrownModel();
  const sparks = Array.from({ length: 16 }, () => spawnSpark(true));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let dpr = Math.min(2, window.devicePixelRatio || 1);
  const syncCanvasSize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };
  syncCanvasSize();

  // State animasi & interaksi
  let theta = reducedMotion ? 0.6 : 0;
  let boost = 0;
  let t = 0;

  let tx = 0;
  let ty = 0;
  let tp = 0;
  let kx = 0;
  let ky = 0;
  let kp = 0;

  let hop = 0;
  let hopV = 0;

  let dragging = false;
  let dragPointerId = null;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let downTime = 0;
  let movedDist = 0;

  // Transformasi 3D (putar Y -> miring X -> perspektif -> roll) & proyeksi layar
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
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const sc = S * (1 + kp * 0.1);
    const up = kp * 16 + hop;
    const bob = reducedMotion ? 0 : Math.sin(t * 1.6) * 3;
    const phi = -0.38 - ky * 0.4 + (reducedMotion ? 0 : Math.sin(t * 0.9) * 0.04);
    const rl = -kx * 0.32;

    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);
    const cosR = Math.cos(rl);
    const sinR = Math.sin(rl);

    const items = [];
    let zmin = Infinity;
    let zmax = -Infinity;

    for (let i = 0; i < polys.length; i++) {
      const pts = polys[i].map((pt) =>
        projectPoint(pt, cosT, sinT, cosP, sinP, cosR, sinR, sc, bob, up)
      );
      const zAvg = (pts[0].tz + pts[1].tz + pts[2].tz + pts[3].tz) * 0.25;
      if (zAvg < zmin) zmin = zAvg;
      if (zAvg > zmax) zmax = zAvg;
      items.push({ type: "poly", pts, z: zAvg });
    }

    for (let i = 0; i < gems.length; i++) {
      const gp = projectPoint(gems[i], cosT, sinT, cosP, sinP, cosR, sinR, sc, bob, up);
      if (gp.tz < zmin) zmin = gp.tz;
      if (gp.tz > zmax) zmax = gp.tz;
      items.push({ type: "gem", pt: gp, z: gp.tz });
    }

    // Painter's algorithm: terjauh (z terbesar) ke terdekat (z terkecil)
    items.sort((a, b) => b.z - a.z);
    const zSpan = zmax - zmin || 1;

    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const depth = clamp((item.z - zmin) / zSpan, 0, 1);

      if (item.type === "poly") {
        const [p0, p1, p2, p3] = item.pts;
        // Normal dari 3 titik pertama untuk shading datar gelap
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
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.lineTo(p3.sx, p3.sy);
        ctx.closePath();

        ctx.shadowBlur = 0;
        ctx.fillStyle = `rgb(${c}, ${c}, ${c + 4})`;
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 122, 26, ${(1 - depth * 0.5).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.shadowColor = "rgba(255, 122, 26, 0.9)";
        ctx.shadowBlur = 9;
        ctx.stroke();
      } else {
        const rad = Math.max(0.5, 2.3 - depth * 0.6);
        ctx.beginPath();
        ctx.arc(item.pt.sx, item.pt.sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = "#ffd9a8";
        ctx.shadowColor = "rgba(255, 122, 26, 0.95)";
        ctx.shadowBlur = 12;
        ctx.fill();
      }
    }

    // Percikan api naik
    if (drawSparks) {
      ctx.save();
      ctx.fillStyle = "#ff9a3c";
      ctx.shadowColor = "rgba(255, 122, 26, 0.95)";
      ctx.shadowBlur = 6;
      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        const alpha = Math.sin(Math.min(1, sp.life) * Math.PI) * 0.9;
        if (alpha <= 0.01) continue;
        const px = sp.x + Math.sin(t * 2 + sp.phase) * 5;
        const py = sp.y - up;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(px, py, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Hormati prefers-reduced-motion: 1 frame statis tanpa loop & tanpa percikan
  if (reducedMotion) {
    renderFrame(false);
    return;
  }

  // Interaksi kursor (area 150px di antara mahkota dan foto profil)
  window.addEventListener(
    "pointermove",
    (e) => {
      if (dragging) return;
      const rect = canvas.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2 + 30);
      const d = Math.hypot(dx, dy);
      if (d > ZONE) {
        tx = 0;
        ty = 0;
        tp = 0;
      } else {
        tp = 1 - d / ZONE;
        const f = Math.min(1, tp * 3);
        tx = clamp(dx / 110, -1, 1) * f;
        ty = clamp(dy / 110, -1, 1) * f;
      }
    },
    { passive: true }
  );

  document.documentElement.addEventListener("mouseleave", () => {
    tx = 0;
    ty = 0;
    tp = 0;
  });

  window.addEventListener("pointerup", (e) => {
    if (e.pointerType === "touch") {
      tx = 0;
      ty = 0;
      tp = 0;
    }
  });

  // Tarik untuk memutar & klik singkat untuk melompat
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    dragPointerId = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
    lastX = e.clientX;
    downTime = performance.now();
    movedDist = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== dragPointerId) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY));
    theta += dx * 0.015;
    boost = clamp(dx * 0.9, -14, 14);
  });

  const endDrag = (e) => {
    if (!dragging || e.pointerId !== dragPointerId) return;
    dragging = false;
    dragPointerId = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const elapsed = performance.now() - downTime;
    if (movedDist < 5 && elapsed < 350) {
      hopV = 190;
      boost = 9;
    }
  };

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  // Jeda animasi saat canvas di luar layar atau tab tersembunyi
  let inViewport = true;
  let rafId = 0;
  let lastTime = 0;

  function step(now) {
    rafId = 0;
    if (!inViewport || document.hidden) return;
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    t += dt;

    theta += (0.9 - kp * 0.4 + boost) * dt;
    if (!dragging) {
      boost *= Math.exp(-dt * 2.5);
    }

    const a = 1 - Math.exp(-dt * 6);
    kx += (tx - kx) * a;
    ky += (ty - ky) * a;
    kp += (tp - kp) * a;
    wrap.style.setProperty("--p", kp.toFixed(3));

    hopV += (-hop * 140 - hopV * 9) * dt;
    hop += hopV * dt;

    for (let i = 0; i < sparks.length; i++) {
      const sp = sparks[i];
      sp.y -= sp.vy * dt;
      sp.life += dt * (0.45 + kp * 0.5);
      if (sp.life >= 1) {
        sparks[i] = spawnSpark(false);
      }
    }

    renderFrame(true);
    rafId = requestAnimationFrame(step);
  }

  function startLoop() {
    if (rafId || !inViewport || document.hidden) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(step);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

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
    io.observe(canvas);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  window.addEventListener("resize", syncCanvasSize, { passive: true });
  startLoop();
}
