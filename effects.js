// Canvas compositor: 48 distinct procedural scenes + 48 pointer modes.
(function () {
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  const TAU = Math.PI * 2;

  const CURSOR_MODES = [
    'magnetic-rift', 'prism-shift', 'ember-wake', 'ink-repel',
    'spotlight-carve', 'parallax-tilt', 'orbit-pull', 'ripple-touch',
    'lens-focus', 'shear-warp', 'comet-tail', 'grid-snap',
    'ink-bloom', 'echo-rings', 'crosshair', 'vortex-spin',
    'star-trail', 'thorns', 'ink-quill', 'ripple-grid',
    'petal-bloom', 'halo-ring', 'compass-needle', 'wave-pulse',
    'brush-arc', 'prism-beam', 'shadow-echo', 'diamond-frame',
    'node-link', 'twin-orbit', 'feather-fan', 'spark-fan',
    'clock-hands', 'pixel-cursor', 'lissajous', 'beam-cross',
    'cascade-dots', 'spiral-dust', 'static-burst', 'ember-fan',
    'bar-meter', 'crescent-sheen', 'radar-sweep', 'fold-ribbon',
    'lens-prism', 'constellation-pin', 'hex-cell', 'drip-trail'
  ];

  let raf = null;
  let rafToken = 0;
  let sceneName = null;
  let palette = { bg: '#0a0a0f', surface: '#13131a', ink: '#f5f1e8', keyword: '#d4af37', accent: '#d4af37', border: '#2a2a3d' };
  let params = { density: 60, speed: 0.75, scale: 1, angle: 0, layers: 4 };
  let cursorMode = 'magnetic-rift';
  let intensity = 1;
  let S = {};
  let cursorParticles = [];
  let running = false;
  let pointer = { x: -9999, y: -9999, active: false };
  let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
  function hexToRgb(hex) {
    const h = String(hex || '#888888').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(c, a) { return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')'; }
  function mix(c1, c2, t) {
    return {
      r: Math.round(c1.r + (c2.r - c1.r) * t),
      g: Math.round(c1.g + (c2.g - c1.g) * t),
      b: Math.round(c1.b + (c2.b - c1.b) * t)
    };
  }
  function pal() {
    return {
      bg: hexToRgb(palette.bg), surface: hexToRgb(palette.surface),
      ink: hexToRgb(palette.ink), keyword: hexToRgb(palette.keyword),
      accent: hexToRgb(palette.accent), border: hexToRgb(palette.border)
    };
  }
  function clear(w, h) { ctx.clearRect(0, 0, w, h); }
  function line(x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color; ctx.lineWidth = width || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function circle(x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function poly(pts, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function glow(x, y, r, c, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function spd() { return 0.35 + params.speed; }
  function sc() { return params.scale || 1; }
  function ang() { return (params.angle || 0) * Math.PI / 180; }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (sceneName && inits[sceneName]) inits[sceneName]();
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- 01 embers ----------
  function initEmbers() {
    S = { p: [] };
    const n = clamp(Math.round(params.density + 16), 20, 130);
    for (let i = 0; i < n; i++) S.p.push({ x: Math.random() * innerWidth, y: innerHeight + Math.random() * 100, r: 1 + Math.random() * 2.5, vy: -(0.35 + Math.random() * 1.25), vx: (Math.random() - 0.5) * 0.6, life: Math.random(), f: Math.random() * TAU });
  }
  function drawEmbers(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const q of S.p) {
      q.x += q.vx + Math.sin(t * 0.001 * s + q.f) * 0.3; q.y += q.vy * (0.55 + s * 0.55); q.life += 0.004 * (0.6 + s); q.f += 0.05 * s;
      if (q.y < -20 || q.life > 1) { q.x = Math.random() * w; q.y = h + Math.random() * 60; q.life = 0; }
      glow(q.x, q.y, q.r * 4 * sc(), p.keyword, (1 - q.life) * 0.85);
    }
  }

  // ---------- 02 cosmic-dust ----------
  function initCosmic() {
    S = { p: [] };
    const n = clamp(Math.round(40 + params.density * 1.15), 40, 150);
    for (let i = 0; i < n; i++) S.p.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 0.5 + Math.random() * 1.6, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, tw: Math.random() * TAU });
  }
  function drawCosmic(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const link = 100 + params.density * 0.35;
    for (let i = 0; i < S.p.length; i++) for (let j = i + 1; j < S.p.length; j++) {
      const a = S.p[i], b = S.p[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < link) line(a.x, a.y, b.x, b.y, rgba(p.accent, (1 - d / link) * 0.22), 1);
    }
    for (const q of S.p) {
      q.x += q.vx * (0.4 + s); q.y += q.vy * (0.4 + s); q.tw += 0.02 * (0.5 + s);
      if (q.x < 0) q.x = w; if (q.x > w) q.x = 0; if (q.y < 0) q.y = h; if (q.y > h) q.y = 0;
      circle(q.x, q.y, q.r * sc(), rgba(p.keyword, 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(q.tw))));
    }
  }

  // ---------- 03 aurora-pulse ----------
  function initAurora() { S = { t: 0 }; }
  function drawAurora(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.0035 * (0.4 + s);
    const bands = clamp(2 + Math.floor(params.density / 28), 2, 5), amp = (36 + params.density * 0.45) * sc();
    for (let i = 0; i < bands; i++) {
      const yb = h * (0.2 + (i / bands) * 0.56);
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 10) {
        const y = yb + Math.sin(x * 0.003 + S.t * (1 + i * 0.4) + i * 1.7) * amp * 0.45 + Math.sin(S.t * 0.7 + i) * 30;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h); ctx.closePath();
      const g = ctx.createLinearGradient(0, yb - 90, 0, h);
      g.addColorStop(0, rgba(i % 2 ? p.keyword : p.accent, Math.max(0.05, 0.2 - i * 0.03)));
      g.addColorStop(1, rgba(p.surface, 0));
      ctx.fillStyle = g; ctx.fill();
    }
  }

  // ---------- 04 geometric-void ----------
  function initGeom() {
    S = { sh: [] };
    const n = clamp(Math.floor(params.density / 3.2), 8, 28);
    for (let i = 0; i < n; i++) S.sh.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, size: (20 + Math.random() * (40 + params.density * 0.3)) * sc(), rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 0.02, sides: 3 + Math.floor(Math.random() * 4), ph: Math.random() * TAU });
  }
  function drawGeom(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const q of S.sh) {
      q.rot += q.vr * (0.4 + s); q.ph += 0.01 * (0.5 + s);
      const r = q.size * (1 + 0.15 * Math.sin(q.ph));
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
      ctx.beginPath();
      for (let i = 0; i < q.sides; i++) { const a = (i / q.sides) * TAU; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.closePath(); ctx.strokeStyle = rgba(i2(q, p), 0.34); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
    }
  }
  function i2(q, p) { return q.sides % 2 ? p.accent : p.keyword; }

  // ---------- 05 rain-streaks ----------
  function initRain() {
    S = { d: [] };
    const w = innerWidth, h = innerHeight, n = clamp(Math.round(34 + params.density * 1.45), 40, 170);
    for (let i = 0; i < n; i++) { const l = Math.random(); S.d.push({ x: Math.random() * w * 1.2, y: Math.random() * (h + 120) - 120, l, len: 12 + l * 26, vy: 6 + l * 10 }); }
  }
  function drawRain(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const a = ang(); ctx.lineCap = 'round';
    for (const q of S.d) {
      const vy = q.vy * (0.45 + s * 0.65), vx = -vy * 0.2 + Math.sin(a) * 3;
      q.x += vx; q.y += vy;
      if (q.y > h + 40) { q.y = -q.len - rand(0, 90); q.x = rand(-10, w * 1.15); }
      if (q.x < -40) q.x = w + 30;
      line(q.x, q.y, q.x - vx * (q.len / Math.max(1, vy)) * 2.4, q.y - q.len, rgba(p.accent, 0.12 + q.l * 0.3), 0.8 + q.l * 1.4);
    }
  }

  // ---------- 06 orbit-rings ----------
  function initOrbit() { S = { t: 0 }; }
  function drawOrbit(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.002 * (0.4 + s);
    const base = Math.min(w, h) * 0.86 * sc(), rings = clamp(3 + Math.floor(params.density / 25), 3, 7), nodes = clamp(Math.floor(params.density / 16), 3, 6);
    ctx.save(); ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < rings; i++) {
      const rx = base * (0.16 + i * 0.09), ry = rx * (0.34 + 0.1 * Math.sin(S.t * 0.9 + i * 1.3)), dir = i % 2 ? 1 : -1;
      ctx.save(); ctx.rotate(dir * S.t * (0.6 + i * 0.16) + i * 0.55);
      ctx.strokeStyle = rgba(i % 2 ? p.keyword : p.accent, Math.max(0.08, 0.22 - i * 0.018)); ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke();
      for (let j = 0; j < nodes; j++) {
        const a = S.t * (1.1 + i * 0.18) * dir + (j / nodes) * TAU;
        circle(Math.cos(a) * rx, Math.sin(a) * ry, 1.4 + (j % 3) * 0.7, rgba(p.keyword, 0.42 + 0.12 * (j % 2)));
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- 07 signal-shutter ----------
  // A heartbeat trace is cut by closing shutter slats: silence at the wrong
  // moment. The first beat survives; later beats flatten as the slats land.
  function initShutter() { S = { t: 0 }; }
  function drawShutter(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const cycle = (t * 0.00022 * (0.4 + s)) % 1;
    const shut = cycle < 0.18 ? 0 : cycle < 0.42 ? (cycle - 0.18) / 0.24 : cycle < 0.8 ? 1 : 1 - (cycle - 0.8) / 0.2;
    const eased = clamp(shut, 0, 1);
    const easedS = eased * eased * (3 - 2 * eased);
    const live = 1 - easedS;
    const baseY = h * 0.66;
    const beats = [0.24, 0.52, 0.78];
    // Shutter slats: each row swells downward as the blind closes.
    const slats = clamp(Math.round(10 + params.density * 0.2), 12, 26);
    const slatFull = h / slats;
    for (let i = 0; i < slats; i++) {
      const y = i * slatFull;
      const sh = slatFull * 0.72 * easedS;
      if (sh > 0.5) {
        ctx.fillStyle = rgba(p.ink, (i % 2 ? 0.06 : 0.1) * easedS);
        ctx.fillRect(0, y, w, sh);
        line(0, y, w, y, rgba(p.ink, 0.12 * easedS), 1);
      }
    }
    // Baseline and pulse trace.
    line(0, baseY, w, baseY, rgba(p.ink, 0.22), 1);
    ctx.save();
    ctx.lineJoin = 'round';
    for (let b = 0; b < beats.length; b++) {
      const amp = (b === 0 ? 1 : live) * (34 + params.density * 0.42) * sc();
      if (amp < 0.9) continue;
      const bx = w * beats[b];
      ctx.beginPath();
      ctx.moveTo(bx - 46 * sc(), baseY);
      ctx.lineTo(bx - 14 * sc(), baseY);
      ctx.lineTo(bx - 4 * sc(), baseY - amp * 0.22);
      ctx.lineTo(bx + 4 * sc(), baseY + amp * 0.22);
      ctx.lineTo(bx + 12 * sc(), baseY - amp * 0.86);
      ctx.lineTo(bx + 22 * sc(), baseY + amp * 0.46);
      ctx.lineTo(bx + 34 * sc(), baseY);
      ctx.lineTo(bx + 78 * sc(), baseY);
      ctx.strokeStyle = rgba(b === 0 ? p.keyword : p.accent, 0.62 - b * 0.08);
      ctx.lineWidth = 2.2 * sc();
      ctx.stroke();
      if (amp > 6) circle(bx + 12 * sc(), baseY - amp * 0.86, 3 * sc(), rgba(p.accent, 0.6));
    }
    ctx.restore();
    // When the shutter lands, a hard rose flatline replaces the trace.
    if (easedS > 0.55) line(0, baseY, w, baseY, rgba(p.accent, (easedS - 0.55) * 1.4), 1.6);
    // Status dot: blinks while the signal lives, goes steady when shut.
    const dotA = 0.3 + 0.6 * live * (0.5 + 0.5 * Math.sin(t * 0.006 * (0.5 + s)));
    circle(w * 0.5, baseY - 96 * sc(), 4.5 * sc(), rgba(p.accent, dotA));
  }

  // ---------- 08 grid-pulse ----------
  function initGrid() { S = { t: 0 }; }
  function drawGrid(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.008 * (0.35 + s);
    const spacing = clamp(74 - params.density * 0.36, 34, 66) * sc(), cx = w * 0.5, cy = h * 0.5, span = Math.hypot(w, h) * 0.55;
    const pa = (S.t * 150) % span, pb = (pa + span * 0.5) % span;
    const xo = (w * 0.5) % spacing, yo = (h * 0.5) % spacing;
    for (let x = -spacing + xo; x <= w + spacing; x += spacing) {
      const d = Math.abs(x - cx), q = Math.exp(-Math.pow((d - pa) / 58, 2)) + 0.55 * Math.exp(-Math.pow((d - pb) / 46, 2));
      line(x, 0, x, h, rgba(p.accent, 0.055 + q * 0.34), 1);
    }
    for (let y = -spacing + yo; y <= h + spacing; y += spacing) {
      const d = Math.abs(y - cy), q = Math.exp(-Math.pow((d - pa) / 58, 2)) + 0.55 * Math.exp(-Math.pow((d - pb) / 46, 2));
      line(0, y, w, y, rgba(p.accent, 0.055 + q * 0.34), 1);
    }
  }

  // ---------- 09 nebula-bloom ----------
  function initNebula() {
    S = { b: [], t: 0 };
    const w = innerWidth, h = innerHeight, n = clamp(4 + Math.floor(params.density / 14), 4, 10);
    for (let i = 0; i < n; i++) S.b.push({ x: Math.random() * w, y: Math.random() * h, r: (130 + Math.random() * Math.min(w, h) * 0.26) * sc(), tint: Math.random(), ph: Math.random() * TAU, vx: rand(-0.14, 0.14), vy: rand(-0.12, 0.12) });
  }
  function drawNebula(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.004 * (0.35 + s);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const q of S.b) {
      q.x += q.vx * (0.4 + s); q.y += q.vy * (0.4 + s);
      if (q.x < -q.r) q.x = w + q.r; if (q.x > w + q.r) q.x = -q.r; if (q.y < -q.r) q.y = h + q.r; if (q.y > h + q.r) q.y = -q.r;
      const r = q.r * (1 + 0.16 * Math.sin(S.t + q.ph)), col = q.tint < 0.55 ? p.keyword : mix(p.accent, p.ink, 0.45);
      const a = 0.075 + 0.045 * (0.5 + 0.5 * Math.sin(S.t * 1.3 + q.ph));
      const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
      g.addColorStop(0, rgba(col, a)); g.addColorStop(0.5, rgba(col, a * 0.38)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  // ---------- 10 tide-lines ----------
  function initTide() { S = { t: 0 }; }
  function drawTide(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.003 * (0.4 + s);
    const lines = clamp(5 + Math.floor(params.density / 12), 5, 12);
    for (let i = 0; i < lines; i++) {
      const k = i / (lines - 1), by = h * (0.2 + k * 0.64), amp = (10 + (i % 4) * 5 + params.density * 0.13) * sc();
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const y = by + Math.sin(x * 0.006 + S.t * (1.2 + i * 0.12) + i * 0.8) * amp + Math.sin(x * 0.013 - S.t * 1.7 + i * 0.4) * amp * 0.35;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(i % 2 ? p.keyword : p.accent, 0.08 + k * 0.24); ctx.lineWidth = 1 + (i % 3) * 0.35; ctx.stroke();
    }
  }

  // ---------- 11 spark-rain ----------
  function initSpark() {
    S = { p: [] };
    const w = innerWidth, h = innerHeight, n = clamp(Math.round(params.density * 1.05 + 8), 20, 110);
    for (let i = 0; i < n; i++) { const l = Math.random(); S.p.push({ x: Math.random() * w, y: Math.random() * (h + 120) - 120, r: 1 + l * 1.8, vy: 3.2 + l * 4.2, vx: rand(-0.45, 0.45), len: 9 + l * 20, tw: Math.random() * TAU, life: Math.random() }); }
  }
  function drawSpark(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const soft = mix(p.keyword, p.ink, 0.55); ctx.lineCap = 'round';
    for (const q of S.p) {
      q.x += q.vx; q.y += q.vy * (0.45 + s * 0.65); q.tw += 0.09 * (0.5 + s); q.life += 0.007 * (0.5 + s);
      if (q.y > h + 30 || q.life > 1) { q.x = Math.random() * w; q.y = rand(-90, -10); q.life = 0; }
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(q.tw)), len = q.len * (0.7 + s * 0.35);
      const g = ctx.createLinearGradient(q.x, q.y, q.x - q.vx * 3, q.y - len);
      g.addColorStop(0, rgba(soft, 0.7 * tw)); g.addColorStop(1, rgba(p.keyword, 0));
      ctx.strokeStyle = g; ctx.lineWidth = q.r * 0.85; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 3, q.y - len); ctx.stroke();
      circle(q.x, q.y, q.r * 0.72 * sc(), rgba(soft, 0.55 * tw));
    }
  }

  // ---------- 12 eclipse-glow ----------
  function initEclipse() { S = { t: 0 }; }
  function drawEclipse(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.004 * (0.4 + s);
    const bright = mix(p.keyword, p.ink, 0.42), cx = w * 0.74, cy = h * 0.27, R = Math.min(w, h) * clamp(0.125 + params.density * 0.0007, 0.125, 0.2) * sc();
    glow(cx, cy, R * 4.4, p.keyword, 0.36);
    const rays = clamp(12 + Math.floor(params.density / 4), 14, 36);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(S.t * 0.4);
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * TAU, len = R * (1.16 + 0.16 * Math.sin(S.t * 2 + i * 1.7));
      line(Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, Math.cos(a) * len, Math.sin(a) * len, rgba(p.accent, 0.2), 1.2);
    }
    ctx.restore();
    circle(cx, cy, R, null, rgba(bright, 0.82), 2);
    circle(cx, cy, R - 1.2, rgba(p.bg, 1));
  }

  // ---------- 13 horizon-bars ----------
  function initHorizon() { S = { t: 0 }; }
  function drawHorizon(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.006 * (0.4 + s);
    const hy = h * 0.62, bars = clamp(6 + Math.floor(params.density / 10), 6, 16);
    const sunR = Math.min(w, h) * 0.12 * sc();
    glow(w * 0.5, hy - sunR * 0.4, sunR * 3.2, p.keyword, 0.22);
    circle(w * 0.5, hy - sunR * 0.4, sunR, rgba(p.keyword, 0.28), rgba(p.keyword, 0.55), 1.5);
    for (let i = 0; i < bars; i++) {
      const k = i / (bars - 1), y = hy + k * (h - hy) * 0.9;
      const alpha = 0.05 + k * 0.22;
      ctx.fillStyle = rgba(i % 2 ? p.accent : p.keyword, alpha);
      const bh = 2 + k * 5 * sc();
      ctx.fillRect(0, y, w, bh);
    }
    line(0, hy, w, hy, rgba(p.ink, 0.25), 1);
    for (let i = 0; i < 5; i++) {
      const x = ((S.t * 40 * (i + 1)) % (w + 200)) - 100;
      line(x, hy, x + 60, h, rgba(p.accent, 0.08), 1);
    }
  }

  // ---------- 14 concentric-arcs ----------
  function initArcs() { S = { t: 0 }; }
  function drawArcs(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.006 * (0.4 + s);
    const cx = w * 0.08, cy = h * 0.92, maxR = Math.hypot(w, h) * 1.05 * sc();
    const n = clamp(5 + Math.floor(params.density / 12), 5, 14);
    for (let i = 0; i < n; i++) {
      const r = maxR * ((i + ((S.t * 0.35) % 1)) / n);
      ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI * 0.5, 0);
      ctx.strokeStyle = rgba(i % 2 ? p.keyword : p.accent, 0.1 + (i / n) * 0.25);
      ctx.lineWidth = 1.2 + (i % 3) * 0.6; ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI * 0.5 + ((S.t * 0.4 + i * 0.33) % 1) * Math.PI * 0.5;
      const r = maxR * 0.72;
      circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3 * sc(), rgba(p.keyword, 0.6));
    }
  }

  // ---------- 15 diagonal-hatch ----------
  function initHatch() { S = { t: 0 }; }
  function drawHatch(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.008 * (0.4 + s);
    const gap = clamp(34 - params.density * 0.14, 14, 30) * sc(), a = ang() || -0.6;
    ctx.save(); ctx.translate(w * 0.5, h * 0.5); ctx.rotate(a);
    const span = Math.hypot(w, h) * 1.2;
    for (let x = -span; x <= span; x += gap) {
      const wave = 0.5 + 0.5 * Math.sin(x * 0.02 + S.t * 2);
      line(x, -span, x, span, rgba(x % (gap * 3) < gap ? p.keyword : p.accent, 0.06 + wave * 0.16), 1 + wave * 1.4);
    }
    ctx.restore();
  }

  // ---------- 16 dot-matrix ----------
  function initDots() { S = { t: 0 }; }
  function drawDots(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.02 * (0.4 + s);
    const gap = clamp(42 - params.density * 0.18, 20, 38) * sc();
    const cols = Math.ceil(w / gap) + 1, rows = Math.ceil(h / gap) + 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * gap, y = r * gap;
      const wave = 0.5 + 0.5 * Math.sin(S.t + c * 0.35 + r * 0.22);
      const rad = (1.2 + wave * 2.6) * sc();
      circle(x, y, rad, rgba((c + r) % 5 === 0 ? p.keyword : p.accent, 0.12 + wave * 0.34));
    }
  }

  // ---------- 17 topographic ----------
  function initTopo() { S = { t: 0 }; }
  function drawTopo(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.003 * (0.4 + s);
    const cx = w * 0.5, cy = h * 0.5, rings = clamp(6 + Math.floor(params.density / 9), 6, 16);
    for (let i = 0; i < rings; i++) {
      const base = (Math.min(w, h) * 0.06 + i * Math.min(w, h) * 0.045) * sc();
      ctx.beginPath();
      for (let k = 0; k <= 64; k++) {
        const a = (k / 64) * TAU;
        const wob = 1 + 0.16 * Math.sin(a * 3 + i * 0.7 + S.t) + 0.08 * Math.sin(a * 5 - S.t * 1.3 + i);
        const x = cx + Math.cos(a) * base * wob * 1.25, y = cy + Math.sin(a) * base * wob * 0.82;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.strokeStyle = rgba(i % 3 === 0 ? p.keyword : p.accent, 0.1 + (i / rings) * 0.22); ctx.lineWidth = 1 + (i % 2) * 0.5; ctx.stroke();
    }
  }

  // ---------- 18 sunburst-rays ----------
  function initSunburst() { S = { t: 0 }; }
  function drawSunburst(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.0025 * (0.4 + s);
    const cx = w * 0.5, cy = h * 0.5, rays = clamp(18 + Math.floor(params.density / 2.4), 20, 64), R = Math.hypot(w, h) * 0.62;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(S.t);
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * TAU, len = R * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(i * 1.7 + S.t * 3)));
      line(Math.cos(a) * 40 * sc(), Math.sin(a) * 40 * sc(), Math.cos(a) * len, Math.sin(a) * len, rgba(i % 3 === 0 ? p.keyword : p.accent, 0.07 + (i % 5) * 0.025), 1 + (i % 4) * 0.4);
    }
    ctx.restore();
    glow(cx, cy, 180 * sc(), p.keyword, 0.14);
  }

  // ---------- 19 bokeh-field ----------
  function initBokeh() {
    S = { b: [] };
    const w = innerWidth, h = innerHeight, n = clamp(12 + Math.floor(params.density / 4), 14, 40);
    for (let i = 0; i < n; i++) S.b.push({ x: Math.random() * w, y: Math.random() * h, r: (18 + Math.random() * 70) * sc(), vx: rand(-0.25, 0.25), vy: rand(-0.2, 0.2), ph: Math.random() * TAU, tint: Math.random() });
  }
  function drawBokeh(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const q of S.b) {
      q.x += q.vx * (0.4 + s); q.y += q.vy * (0.4 + s); q.ph += 0.01 * (0.5 + s);
      if (q.x < -q.r) q.x = w + q.r; if (q.x > w + q.r) q.x = -q.r; if (q.y < -q.r) q.y = h + q.r; if (q.y > h + q.r) q.y = -q.r;
      const r = q.r * (1 + 0.1 * Math.sin(q.ph));
      circle(q.x, q.y, r, rgba(q.tint < 0.5 ? p.keyword : p.accent, 0.05 + 0.04 * (0.5 + 0.5 * Math.sin(q.ph))), rgba(q.tint < 0.5 ? p.keyword : p.accent, 0.16), 1.2);
    }
    ctx.restore();
  }

  // ---------- 20 muted-waveform ----------
  // A live audio waveform plays until a vertical gate; past the gate the same
  // bars collapse to dead flat ticks. The playhead stops at the cut.
  function initWave() { S = { t: 0 }; }
  function drawWave(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const cycle = (t * 0.0002 * (0.4 + s)) % 1;
    const baseY = h * 0.66, gateX = w * 0.56;
    const gap = clamp(11 - params.density * 0.06, 6, 9) * sc();
    const maxH = Math.min(112, h * 0.16) * sc();
    const playhead = Math.min(gateX, cycle * w * 1.18);
    // Centered baseline.
    line(0, baseY, w, baseY, rgba(p.ink, 0.12), 1);
    for (let x = gap * 0.5; x < w; x += gap) {
      if (x < gateX) {
        const env = (0.18 + 0.82 * Math.pow(Math.abs(Math.sin(x * 0.023 + t * 0.0016 * (0.4 + s))), 1.4)) * (0.55 + 0.45 * Math.sin(x * 0.006 + 1.2));
        const hh = maxH * env;
        const heard = x < playhead;
        const a = heard ? 0.22 + env * 0.36 : 0.07;
        ctx.fillStyle = rgba(x > gateX - gap * 2.5 ? p.accent : p.keyword, a);
        ctx.fillRect(x - gap * 0.28, baseY - hh, Math.max(2, gap * 0.56), hh * 2);
      } else {
        // Muted region: dead flat ticks, no signal.
        ctx.fillStyle = rgba(p.ink, x < playhead ? 0.22 : 0.08);
        ctx.fillRect(x - gap * 0.28, baseY - 1, Math.max(2, gap * 0.56), 2);
      }
    }
    // The cut: a hard vertical blade where sound stops.
    const bladeTop = baseY - maxH - 22 * sc(), bladeBot = baseY + maxH + 22 * sc();
    line(gateX, bladeTop, gateX, bladeBot, rgba(p.accent, 0.6), 1.6);
    for (let i = -2; i <= 2; i++) line(gateX - 8 * sc(), baseY + i * 14 * sc(), gateX + 8 * sc(), baseY + i * 14 * sc(), rgba(p.accent, 0.3), 1);
    circle(gateX, bladeTop, 4 * sc(), rgba(p.accent, 0.65));
    // Playhead rakes left to right and dies at the gate.
    if (cycle * w * 1.18 < gateX) {
      glow(playhead, baseY, 44 * sc(), p.keyword, 0.16);
      line(playhead, bladeTop + 8 * sc(), playhead, bladeBot - 8 * sc(), rgba(p.keyword, 0.4), 1.2);
    }
  }

  // ---------- 21 constellation-web ----------
  function initConstellation() {
    S = { stars: [], links: [] };
    const w = innerWidth, h = innerHeight, n = clamp(14 + Math.floor(params.density / 5), 16, 34);
    for (let i = 0; i < n; i++) S.stars.push({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.2, ph: Math.random() * TAU });
    for (let i = 0; i < n; i++) {
      let best = -1, bd = 1e9;
      for (let j = 0; j < n; j++) if (j !== i) { const d = Math.hypot(S.stars[i].x - S.stars[j].x, S.stars[i].y - S.stars[j].y); if (d < bd) { bd = d; best = j; } }
      if (best >= 0 && bd < Math.min(w, h) * 0.34) S.links.push([i, best]);
    }
  }
  function drawConstellation(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const [i, j] of S.links) {
      const a = S.stars[i], b = S.stars[j];
      line(a.x, a.y, b.x, b.y, rgba(p.accent, 0.14 + 0.06 * Math.sin(t * 0.001 * s + i)), 1);
    }
    for (const q of S.stars) {
      const tw = 0.5 + 0.5 * Math.sin(q.ph + t * 0.0015 * (0.5 + s));
      glow(q.x, q.y, q.r * 6 * sc(), p.keyword, 0.25 + tw * 0.35);
      circle(q.x, q.y, q.r * sc(), rgba(p.keyword, 0.55 + tw * 0.4));
    }
  }

  // ---------- 22 ripples ----------
  function initRipples() {
    S = { pts: [] };
    const w = innerWidth, h = innerHeight;
    for (let i = 0; i < 3; i++) S.pts.push({ x: w * (0.2 + i * 0.3), y: h * (0.3 + (i % 2) * 0.4), ph: i * 0.33 });
  }
  function drawRipples(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const maxR = Math.min(w, h) * 0.55 * sc();
    for (const q of S.pts) {
      for (let i = 0; i < 5; i++) {
        const k = ((t * 0.00018 * (0.4 + s) + q.ph + i * 0.2) % 1);
        const r = k * maxR;
        circle(q.x, q.y, r, null, rgba(i % 2 ? p.keyword : p.accent, (1 - k) * 0.34), 1.2 + (1 - k) * 1.2);
      }
      circle(q.x, q.y, 3 * sc(), rgba(p.keyword, 0.6));
    }
  }

  // ---------- 23 prism-shards ----------
  function initPrism() {
    S = { sh: [] };
    const w = innerWidth, h = innerHeight, n = clamp(8 + Math.floor(params.density / 6), 10, 26);
    for (let i = 0; i < n; i++) {
      const cx = Math.random() * w, cy = Math.random() * h, r = (40 + Math.random() * 130) * sc(), a = Math.random() * TAU;
      S.sh.push({ pts: [[cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a + 2.1) * r * 0.7, cy + Math.sin(a + 2.1) * r * 0.7], [cx + Math.cos(a + 4.2) * r * 0.85, cy + Math.sin(a + 4.2) * r * 0.85]], rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 0.008, cx, cy, tint: Math.random(), ph: Math.random() * TAU });
    }
  }
  function drawPrism(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const q of S.sh) {
      q.rot += q.vr * (0.4 + s); q.ph += 0.01 * (0.5 + s);
      ctx.save(); ctx.translate(q.cx, q.cy); ctx.rotate(q.rot); ctx.translate(-q.cx, -q.cy);
      const col = q.tint < 0.5 ? p.keyword : p.accent;
      poly(q.pts, rgba(col, 0.05 + 0.04 * Math.sin(q.ph)), rgba(col, 0.28), 1.1);
      ctx.restore();
    }
  }

  // ---------- 24 vertical-bars ----------
  function initBars() {
    S = { bars: [] };
    const n = clamp(10 + Math.floor(params.density / 4), 12, 36);
    for (let i = 0; i < n; i++) S.bars.push({ ph: Math.random() * TAU, sp: rand(0.6, 1.8), w: rand(0.3, 0.9) });
  }
  function drawBars(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const n = S.bars.length, gap = w / n;
    for (let i = 0; i < n; i++) {
      const q = S.bars[i], hh = h * (0.08 + 0.34 * (0.5 + 0.5 * Math.sin(t * 0.0012 * q.sp * (0.5 + s) + q.ph)));
      const bw = gap * q.w * 0.7;
      ctx.fillStyle = rgba(i % 3 === 0 ? p.keyword : p.accent, 0.1 + 0.16 * (hh / h));
      ctx.fillRect(i * gap + (gap - bw) / 2, h - hh, bw, hh);
    }
    line(0, h * 0.86, w, h * 0.86, rgba(p.ink, 0.12), 1);
  }

  // ---------- 25 debt-ledger ----------
  // A ruled account book with a continuously swinging balance scale: the
  // borrowed-comfort pan rides light while the deferred-debt pan settles under
  // smoothly crossfading weights, ratchet ticks, tally marks and a due stamp.
  // Every motion envelope is anchored to t with a seed — no modulo wraps.
  function initDebt() { S = { phase: 0.42, loadPhase: 1.18 }; }
  function drawDebt(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const tt = t * 0.001;
    const smooth = (v) => { const x = clamp(v, 0, 1); return x * x * (3 - 2 * x); };
    // Ledger ruling and margin rules (static grid, no wrapped offset).
    const rowH = clamp(48 - params.density * 0.2, 32, 44) * sc();
    const rowBase = h - Math.floor(h / rowH) * rowH;
    for (let y = rowBase * 0.5; y < h; y += rowH) line(0, y, w, y, rgba(p.ink, 0.06), 1);
    line(w * 0.11, 0, w * 0.11, h, rgba(p.accent, 0.2), 1.1);
    line(w * 0.89, 0, w * 0.89, h, rgba(p.accent, 0.2), 1.1);

    // Continuous, t-anchored envelopes: pendulum beam + slow load tide.
    const wBeam = TAU * (0.085 + 0.03 * s);
    const wLoad = wBeam * 0.5;
    const beamPhase = tt * wBeam + S.phase;
    const load = smooth(0.5 - 0.5 * Math.cos(tt * wLoad + S.loadPhase));
    const tilt = 0.09 + 0.26 * (0.5 - 0.5 * Math.cos(beamPhase));

    // Ticking balance: borrowed comfort (left, light) vs deferred debt (right, heavy).
    const cx = w * 0.5, pivotY = Math.max(74, h * 0.17), half = Math.min(152, w * 0.16) * sc();
    const rx = cx + Math.cos(tilt) * half, ry = pivotY + Math.sin(tilt) * half;
    const lx = cx - Math.cos(tilt) * half, ly = pivotY - Math.sin(tilt) * half;
    // Post, pivot and ratchet ticks that ease on as the load tide rises.
    const postH = 74 * sc();
    line(cx, pivotY, cx, pivotY + postH, rgba(p.ink, 0.22), 1.6);
    poly([[cx, pivotY], [cx - 16 * sc(), pivotY + 26 * sc()], [cx + 16 * sc(), pivotY + 26 * sc()]], rgba(p.accent, 0.3));
    line(cx - half * 0.72, pivotY + postH, cx + half * 0.72, pivotY + postH, rgba(p.ink, 0.16), 1.4);
    const ticks = 12;
    for (let i = 0; i < ticks; i++) {
      const a = Math.PI * 0.18 + (i / (ticks - 1)) * Math.PI * 0.64;
      const r1 = 26 * sc(), r2 = 34 * sc();
      const x1 = cx + Math.cos(a) * r1, y1 = pivotY + Math.sin(a) * r1;
      const x2 = cx + Math.cos(a) * r2, y2 = pivotY + Math.sin(a) * r2;
      line(x1, y1, x2, y2, rgba(p.ink, 0.16), 1.4);
      const lit = smooth((load * (ticks - 0.5) - i) / 0.9);
      if (lit > 0.001) line(x1, y1, x2, y2, rgba(p.accent, 0.68 * lit), 1.4 + 0.5 * lit);
    }
    line(lx, ly, rx, ry, rgba(p.ink, 0.52), 2.4 * sc());
    circle(cx, pivotY, 5 * sc(), rgba(p.ink, 0.62));
    // Pans hang from the beam ends; the heavy right pan carries stacked weights.
    const drop = 54 * sc();
    const drawPan = (px, py, col, weights) => {
      line(px - 26 * sc(), py, px, py + drop, rgba(p.ink, 0.3), 1);
      line(px + 26 * sc(), py, px, py + drop, rgba(p.ink, 0.3), 1);
      ctx.beginPath(); ctx.moveTo(px - 36 * sc(), py + drop); ctx.quadraticCurveTo(px, py + drop + 30 * sc(), px + 36 * sc(), py + drop); ctx.closePath();
      ctx.fillStyle = rgba(col, 0.2); ctx.fill();
      ctx.strokeStyle = rgba(col, 0.62); ctx.lineWidth = 1.4; ctx.stroke();
      for (let i = 0; i < weights.length; i++) {
        const wa = weights[i];
        if (wa <= 0.001) continue;
        const bw = 22 * sc(), bh = 8 * sc();
        ctx.fillStyle = rgba(col, 0.48 * wa);
        ctx.fillRect(px - bw / 2 + (i % 2 ? 3 : -2) * sc(), py + drop - 10 * sc() - i * (bh + 2 * sc()), bw, bh);
      }
    };
    drawPan(lx, ly, p.keyword, []);
    const stack = [];
    for (let i = 0; i < 5; i++) stack.push(smooth((load * 5.4 - i) / 1.15));
    drawPan(rx, ry, p.accent, stack);
    // Tally slips accrue on the lower-right ledger, crossfaded by load.
    const tallyX = w * 0.64, tallyY = h * 0.86, strokeH = 20 * sc();
    for (let g = 0; g < 5; g++) {
      const ga = 0.22 + 0.78 * smooth((load * 5.2 - g) / 1.1);
      const gx = tallyX + g * 30 * sc();
      for (let k = 0; k < 4; k++) line(gx + k * 5 * sc(), tallyY, gx + k * 5 * sc(), tallyY - strokeH, rgba(p.keyword, 0.44 * ga), 1.6);
      line(gx - 2 * sc(), tallyY - strokeH + 4 * sc(), gx + 17 * sc(), tallyY - 4 * sc(), rgba(p.accent, 0.58 * ga), 1.6);
    }
    // Due stamp breathes on a smooth cosine envelope (never blinks or jumps).
    const sx = w * 0.2, sy = h * 0.86;
    const pulse = 0.42 + 0.34 * (0.5 + 0.5 * Math.cos(tt * wLoad * 1.7 + S.phase));
    circle(sx, sy - 10 * sc(), 13 * sc(), null, rgba(p.accent, pulse), 1.8);
    line(sx, sy - 10 * sc(), sx, sy - 18 * sc(), rgba(p.accent, pulse), 1.6);
    line(sx, sy - 10 * sc(), sx + 6 * sc(), sy - 7 * sc(), rgba(p.accent, pulse), 1.6);
  }

  // ---------- 26 root-sprout ----------
  // Botanical cross-section: soil horizon with a sun above, a branching root
  // system below drinking downward through strata, then one shoot reaching up.
  function initSprout() {
    S = { roots: [], t: 0, seed: null };
    const w = innerWidth, h = innerHeight;
    const surf = h * 0.6;
    const grow = (x, y, ang, len, depth, width) => {
      if (depth > 5 || len < 4) return;
      const x2 = x + Math.sin(ang) * len, y2 = y + Math.cos(ang) * len;
      S.roots.push({ x1: x, y1: y, x2, y2, d: depth, w: width, seed: rand(0, TAU) });
      const branches = depth < 2 ? 2 : (Math.random() < 0.62 ? 2 : 1);
      for (let i = 0; i < branches; i++) {
        const spread = (i - (branches - 1) / 2) * rand(0.5, 0.95) + rand(-0.2, 0.2);
        grow(x2, y2, clamp(ang + spread, -1.25, 1.25), len * rand(0.66, 0.84), depth + 1, width * 0.7);
      }
    };
    // Seed at the soil line: two flanking roots plus a central taproot.
    grow(w * 0.5, surf, -0.38, 74 * sc(), 0, 3.8 * sc());
    grow(w * 0.5, surf, 0.34, 84 * sc(), 0, 4.2 * sc());
    grow(w * 0.5, surf, 0.04, 96 * sc(), 0, 4.6 * sc());
    S.seed = { x: w * 0.5, y: surf };
  }
  function drawSprout(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const surf = S.seed.y;
    // Light waiting above the soil line.
    glow(w * 0.5, surf * 0.32, Math.min(w, h) * 0.42 * sc(), p.keyword, 0.2);
    const sunR = (20 + Math.sin(t * 0.0011 * (0.4 + s)) * 3) * sc();
    circle(w * 0.5, surf * 0.32, sunR, rgba(p.keyword, 0.5));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + t * 0.0002 * (0.4 + s);
      line(w * 0.5 + Math.cos(a) * sunR * 1.4, surf * 0.32 + Math.sin(a) * sunR * 1.4, w * 0.5 + Math.cos(a) * sunR * 2.0, surf * 0.32 + Math.sin(a) * sunR * 2.0, rgba(p.keyword, 0.34), 1.4);
    }
    // Soil horizon plus wavy strata beneath it.
    const layers = clamp(params.layers, 3, 7);
    const cycle = (t * 0.00036 * (0.4 + s)) % 1.35;
    const growP = clamp(cycle / 1.1, 0, 1);
    for (let i = 0; i < layers; i++) {
      const yBase = surf + (i / layers) * (h - surf);
      const amp = (4 + i * 2) * sc();
      ctx.beginPath();
      for (let x = 0; x <= w + 12; x += 12) {
        const y = yBase + Math.sin(x * 0.012 + i * 1.9) * amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(i % 2 ? p.keyword : p.ink, 0.1 + i * 0.015);
      ctx.lineWidth = i === 0 ? 2 : 1;
      ctx.stroke();
    }
    // Root branches reveal downward, branch by branch.
    for (const r of S.roots) {
      const local = clamp((growP - r.d * 0.1) / 0.22, 0, 1);
      if (local <= 0) continue;
      const ex = r.x1 + (r.x2 - r.x1) * local, ey = r.y1 + (r.y2 - r.y1) * local;
      const sway = Math.sin(t * 0.0012 * (0.4 + s) + r.seed) * 1.6 * sc();
      line(r.x1, r.y1, ex + sway, ey, rgba(r.d < 2 ? p.ink : p.keyword, 0.44 - r.d * 0.045), Math.max(1, r.w * (1 - r.d * 0.12)));
      if (local >= 1 && r.d >= 4) circle(ex + sway, ey, 2.2 * sc(), rgba(p.keyword, 0.52));
    }
    // Only after the roots have drunk does the shoot rise toward the light.
    const shootP = clamp((cycle - 0.55) / 0.5, 0, 1);
    if (shootP > 0) {
      const topY = surf - (surf * 0.3) * shootP;
      const bend = Math.sin(shootP * Math.PI * 0.5) * 10 * sc();
      ctx.beginPath();
      ctx.moveTo(w * 0.5, surf);
      ctx.quadraticCurveTo(w * 0.5 + bend, (surf + topY) / 2, w * 0.5 + bend * 0.5, topY);
      ctx.strokeStyle = rgba(p.keyword, 0.74); ctx.lineWidth = 2.6 * sc(); ctx.stroke();
      if (shootP > 0.45) {
        const ly = surf - (surf * 0.3) * (shootP - 0.4) * 0.8, lx = w * 0.5 + bend * 0.7;
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(-0.6);
        ctx.beginPath(); ctx.ellipse(11 * sc(), 0, 11 * sc(), 4 * sc(), 0, 0, TAU);
        ctx.fillStyle = rgba(p.keyword, 0.52); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(lx, ly + 8 * sc()); ctx.rotate(0.55);
        ctx.beginPath(); ctx.ellipse(-11 * sc(), 0, 11 * sc(), 4 * sc(), 0, 0, TAU);
        ctx.fillStyle = rgba(p.keyword, 0.44); ctx.fill(); ctx.restore();
      }
    }
    // Seed husk marking the soil line.
    circle(w * 0.5, surf, 5 * sc(), rgba(p.accent, 0.62));
  }

  // ---------- 27 ink-splatter ----------
  function initInk() {
    S = { blobs: [], drops: [] };
    const w = innerWidth, h = innerHeight, n = clamp(3 + Math.floor(params.density / 18), 4, 9);
    for (let i = 0; i < n; i++) {
      const pts = [], cx = Math.random() * w, cy = Math.random() * h, base = (30 + Math.random() * 90) * sc();
      for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, r = base * (0.55 + Math.random() * 0.75); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8]); }
      S.blobs.push({ pts, cx, cy, ph: Math.random() * TAU });
    }
    for (let i = 0; i < 40; i++) S.drops.push({ x: Math.random() * w, y: Math.random() * h, r: (1 + Math.random() * 4) * sc(), ph: Math.random() * TAU });
  }
  function drawInk(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const b of S.blobs) {
      const pulse = 1 + 0.04 * Math.sin(t * 0.001 * (0.5 + s) + b.ph);
      const pts = b.pts.map(([x, y]) => [b.cx + (x - b.cx) * pulse, b.cy + (y - b.cy) * pulse]);
      poly(pts, rgba(p.keyword, 0.07), rgba(p.keyword, 0.22), 1.2);
    }
    for (const d of S.drops) circle(d.x, d.y, d.r, rgba(p.accent, 0.12 + 0.12 * (0.5 + 0.5 * Math.sin(d.ph + t * 0.001))));
  }

  // ---------- 28 paper-fibers ----------
  function initFibers() {
    S = { f: [] };
    const w = innerWidth, h = innerHeight, n = clamp(30 + Math.floor(params.density * 1.2), 40, 140);
    for (let i = 0; i < n; i++) S.f.push({ x: Math.random() * w, y: Math.random() * h, len: (20 + Math.random() * 90) * sc(), a: rand(-0.5, 0.5), bend: rand(-0.4, 0.4), ph: Math.random() * TAU, tint: Math.random() });
  }
  function drawFibers(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const q of S.f) {
      const sway = Math.sin(t * 0.0006 * (0.5 + s) + q.ph) * 0.12;
      const x2 = q.x + Math.cos(q.a + sway) * q.len, y2 = q.y + Math.sin(q.a + sway) * q.len;
      const mx = (q.x + x2) / 2 + Math.cos(q.a + 1.57) * q.len * q.bend, my = (q.y + y2) / 2 + Math.sin(q.a + 1.57) * q.len * q.bend;
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.strokeStyle = rgba(q.tint < 0.5 ? p.accent : p.keyword, 0.1 + 0.08 * Math.sin(q.ph)); ctx.lineWidth = 0.8 + (q.tint * 0.8); ctx.stroke();
    }
  }

  // ---------- 29 halftone-gradient ----------
  function initHalftone() { S = { t: 0 }; }
  function drawHalftone(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.01 * (0.4 + s);
    const gap = clamp(26 - params.density * 0.1, 12, 22) * sc(), a = ang() || 0.35;
    ctx.save(); ctx.translate(w * 0.5, h * 0.5); ctx.rotate(a);
    const span = Math.hypot(w, h) * 0.7;
    for (let y = -span; y <= span; y += gap) for (let x = -span; x <= span; x += gap) {
      const k = 0.5 + 0.5 * Math.sin(x * 0.006 + y * 0.004 + S.t);
      const r = (0.4 + k * gap * 0.42);
      circle(x, y, r, rgba(k > 0.55 ? p.keyword : p.accent, 0.08 + k * 0.22));
    }
    ctx.restore();
  }

  // ---------- 30 circuit-traces ----------
  function initCircuit() {
    S = { paths: [], nodes: [] };
    const w = innerWidth, h = innerHeight, n = clamp(6 + Math.floor(params.density / 8), 8, 20);
    for (let i = 0; i < n; i++) {
      let x = Math.random() * w, y = Math.random() * h; const pts = [[x, y]];
      for (let k = 0; k < 4; k++) { if (k % 2 === 0) x += rand(-160, 160); else y += rand(-120, 120); pts.push([x, y]); }
      S.paths.push({ pts, ph: Math.random() * TAU, tint: Math.random() });
      S.nodes.push({ x: pts[pts.length - 1][0], y: pts[pts.length - 1][1], ph: Math.random() * TAU });
    }
  }
  function drawCircuit(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const q of S.paths) {
      const a = 0.1 + 0.1 * (0.5 + 0.5 * Math.sin(t * 0.001 * (0.5 + s) + q.ph));
      ctx.beginPath(); ctx.moveTo(q.pts[0][0], q.pts[0][1]);
      for (let i = 1; i < q.pts.length; i++) ctx.lineTo(q.pts[i][0], q.pts[i][1]);
      ctx.strokeStyle = rgba(q.tint < 0.5 ? p.accent : p.keyword, a); ctx.lineWidth = 1.2; ctx.stroke();
    }
    for (const n of S.nodes) {
      const tw = 0.5 + 0.5 * Math.sin(t * 0.002 * (0.5 + s) + n.ph);
      circle(n.x, n.y, 3.2 * sc(), rgba(p.keyword, 0.3 + tw * 0.4), rgba(p.keyword, 0.5), 1);
    }
  }

  // ---------- 31 mountain-ridges ----------
  function initRidges() { S = { t: 0 }; }
  function drawRidges(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.002 * (0.4 + s);
    const layers = clamp(3 + Math.floor(params.layers || 4), 3, 7);
    for (let l = 0; l < layers; l++) {
      const k = l / (layers - 1), baseY = h * (0.42 + k * 0.42), amp = (30 + k * 80) * sc();
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) {
        const y = baseY - Math.abs(Math.sin(x * 0.004 + l * 1.7 + S.t * (0.6 + l * 0.2))) * amp - Math.sin(x * 0.011 + l) * amp * 0.25;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h); ctx.closePath();
      ctx.fillStyle = rgba(l % 2 ? p.accent : p.keyword, 0.05 + k * 0.08); ctx.fill();
      ctx.strokeStyle = rgba(l % 2 ? p.keyword : p.accent, 0.12 + k * 0.16); ctx.lineWidth = 1.2; ctx.stroke();
    }
  }

  // ---------- 32 city-skyline ----------
  function initCity() {
    S = { b: [] };
    const w = innerWidth, h = innerHeight, n = clamp(14 + Math.floor(params.density / 4), 16, 40);
    let x = -20;
    for (let i = 0; i < n; i++) {
      const bw = (18 + Math.random() * 48) * sc(), bh = (60 + Math.random() * 220) * sc();
      S.b.push({ x, w: bw, h: bh, wins: Math.floor(bh / (18 * sc())), ph: Math.random() * TAU });
      x += bw + rand(2, 14) * sc();
    }
    S.span = Math.max(x, w);
  }
  function drawCity(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const offset = ((t * 0.004 * (0.4 + s)) % S.span);
    for (const b of S.b) {
      const bx = ((b.x - offset) % S.span + S.span) % S.span - 40;
      ctx.fillStyle = rgba(p.accent, 0.07); ctx.fillRect(bx, h - b.h, b.w, b.h);
      ctx.strokeStyle = rgba(p.accent, 0.18); ctx.lineWidth = 1; ctx.strokeRect(bx, h - b.h, b.w, b.h);
      for (let k = 0; k < b.wins; k++) {
        if (Math.sin(k * 7.3 + b.ph + t * 0.001) > 0.1) {
          ctx.fillStyle = rgba(p.keyword, 0.18 + 0.14 * Math.sin(k + b.ph));
          ctx.fillRect(bx + b.w * 0.22, h - b.h + 10 * sc() + k * 18 * sc(), b.w * 0.2, 6 * sc());
          ctx.fillRect(bx + b.w * 0.58, h - b.h + 10 * sc() + k * 18 * sc(), b.w * 0.2, 6 * sc());
        }
      }
    }
  }

  // ---------- 33 clock-ticks ----------
  function initClock() { S = { t: 0 }; }
  function drawClock(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.0015 * (0.4 + s);
    const cx = w * 0.5, cy = h * 0.5, R = Math.min(w, h) * 0.42 * sc(), ticks = clamp(36 + Math.floor(params.density / 2), 40, 90);
    ctx.save(); ctx.translate(cx, cy);
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * TAU + S.t * 0.4, major = i % 5 === 0;
      const r1 = R * (major ? 0.88 : 0.94), r2 = R;
      line(Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2, rgba(major ? p.keyword : p.accent, major ? 0.4 : 0.2), major ? 2 : 1);
    }
    circle(0, 0, R, null, rgba(p.accent, 0.14), 1);
    const ha = S.t * 2.4, ma = S.t * 12;
    line(0, 0, Math.cos(ha) * R * 0.5, Math.sin(ha) * R * 0.5, rgba(p.keyword, 0.5), 2.4);
    line(0, 0, Math.cos(ma) * R * 0.78, Math.sin(ma) * R * 0.78, rgba(p.keyword, 0.35), 1.6);
    circle(0, 0, 4 * sc(), rgba(p.keyword, 0.6));
    ctx.restore();
  }

  // ---------- 34 woven-lines ----------
  function initWoven() { S = { t: 0 }; }
  function drawWoven(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.004 * (0.4 + s);
    const n = clamp(8 + Math.floor(params.density / 8), 10, 20);
    for (let i = 0; i < n; i++) {
      const yb = h * ((i + 0.5) / n);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 10) {
        const y = yb + Math.sin(x * 0.008 + S.t * (1 + i * 0.1) + i * 0.9) * (18 + params.density * 0.2) * sc();
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(i % 2 ? p.accent : p.keyword, 0.12 + (i % 3) * 0.05); ctx.lineWidth = 1.2; ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      const xb = w * ((i + 0.5) / n);
      ctx.beginPath();
      for (let y = 0; y <= h; y += 10) {
        const x = xb + Math.sin(y * 0.008 - S.t * (1 + i * 0.1) + i * 0.7) * (18 + params.density * 0.2) * sc();
        if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(i % 2 ? p.keyword : p.accent, 0.07 + (i % 3) * 0.03); ctx.lineWidth = 1; ctx.stroke();
    }
  }

  // ---------- 35 radial-burst ----------
  function initBurst() { S = { t: 0 }; }
  function drawBurst(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.01 * (0.4 + s);
    const cx = w * 0.5, cy = h * 0.5, n = clamp(30 + Math.floor(params.density * 0.8), 40, 110);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.sin(i * 3.1) * 0.1, k = (S.t * 0.4 + i * 0.137) % 1;
      const r1 = (40 + k * Math.min(w, h) * 0.55) * sc(), r2 = r1 + (10 + (i % 4) * 6) * sc();
      line(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, rgba(i % 3 === 0 ? p.keyword : p.accent, (1 - k) * 0.45), 1.4 + (i % 3) * 0.5);
    }
    glow(cx, cy, 90 * sc(), p.keyword, 0.16);
  }

  // ---------- 36 wave-mesh ----------
  function initMesh() { S = { t: 0 }; }
  function drawMesh(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.006 * (0.4 + s);
    const cols = clamp(10 + Math.floor(params.density / 6), 12, 26), rows = clamp(6 + Math.floor(params.density / 12), 8, 16);
    const topY = h * 0.18, botY = h * 0.88;
    for (let r = 0; r <= rows; r++) {
      const k = r / rows, y = topY + (botY - topY) * k * k;
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const x = (c / cols) * w;
        const yy = y + Math.sin(c * 0.5 + S.t * 2 + r * 0.4) * (4 + k * 22) * sc();
        if (c === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.strokeStyle = rgba(r % 2 ? p.accent : p.keyword, 0.08 + k * 0.16); ctx.lineWidth = 1; ctx.stroke();
    }
    for (let c = 0; c <= cols; c++) {
      const x = (c / cols) * w;
      ctx.beginPath();
      for (let r = 0; r <= rows; r++) {
        const k = r / rows, y = topY + (botY - topY) * k * k;
        const yy = y + Math.sin(c * 0.5 + S.t * 2 + r * 0.4) * (4 + k * 22) * sc();
        if (r === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.strokeStyle = rgba(p.accent, 0.06); ctx.lineWidth = 1; ctx.stroke();
    }
  }

  // ---------- 37 falling-blocks ----------
  function initBlocks() {
    S = { b: [] };
    const w = innerWidth, h = innerHeight, n = clamp(10 + Math.floor(params.density / 5), 12, 30);
    for (let i = 0; i < n; i++) { const sz = (14 + Math.random() * 34) * sc(); S.b.push({ x: Math.random() * w, y: Math.random() * h, s: sz, vy: 0.6 + Math.random() * 2.2, vx: rand(-0.2, 0.2), rot: Math.random() * TAU, vr: rand(-0.02, 0.02), tint: Math.random() }); }
  }
  function drawBlocks(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const q of S.b) {
      q.y += q.vy * (0.4 + s); q.x += q.vx; q.rot += q.vr * (0.4 + s);
      if (q.y > h + q.s) { q.y = -q.s; q.x = Math.random() * w; }
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
      ctx.fillStyle = rgba(q.tint < 0.5 ? p.accent : p.keyword, 0.08 + q.tint * 0.08);
      ctx.strokeStyle = rgba(q.tint < 0.5 ? p.accent : p.keyword, 0.26); ctx.lineWidth = 1.1;
      ctx.fillRect(-q.s / 2, -q.s / 2, q.s, q.s); ctx.strokeRect(-q.s / 2, -q.s / 2, q.s, q.s);
      ctx.restore();
    }
  }

  // ---------- 38 starfield-drift ----------
  function initStarfield() {
    S = { st: [] };
    const w = innerWidth, h = innerHeight, n = clamp(80 + params.density * 2.2, 100, 300);
    for (let i = 0; i < n; i++) S.st.push({ a: Math.random() * TAU, r: Math.random(), z: 0.3 + Math.random() * 1.7, tint: Math.random() });
  }
  function drawStarfield(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const cx = w * 0.5, cy = h * 0.5, R = Math.hypot(w, h) * 0.62;
    for (const q of S.st) {
      q.r += 0.0018 * q.z * (0.4 + s);
      if (q.r > 1) { q.r = 0.02; q.a = Math.random() * TAU; }
      const r = q.r * R, len = (4 + q.z * 10) * q.r * sc();
      const x = cx + Math.cos(q.a) * r, y = cy + Math.sin(q.a) * r;
      line(x, y, cx + Math.cos(q.a) * (r - len), cy + Math.sin(q.a) * (r - len), rgba(q.tint < 0.6 ? p.keyword : p.accent, 0.15 + q.r * 0.55), 0.8 + q.z * 0.6);
    }
  }

  // ---------- 39 smoke-plumes ----------
  function initSmoke() {
    S = { cols: [] };
    const w = innerWidth, h = innerHeight, n = clamp(4 + Math.floor(params.density / 16), 5, 10);
    for (let i = 0; i < n; i++) S.cols.push({ x: w * ((i + 0.5) / n) + rand(-30, 30), ph: Math.random() * TAU, w: (30 + Math.random() * 50) * sc(), tint: Math.random() });
  }
  function drawSmoke(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const c of S.cols) {
      for (let k = 0; k < 5; k++) {
        const yy = h - ((t * 0.02 * (0.4 + s) + k * 90 + c.ph * 30) % (h + 160));
        const xx = c.x + Math.sin(yy * 0.012 + c.ph + t * 0.0008) * 50 * sc();
        const r = c.w * (0.5 + (1 - yy / h) * 0.8);
        glow(xx, yy, r, c.tint < 0.5 ? p.accent : p.keyword, 0.045 + 0.03 * (1 - yy / h));
      }
    }
  }

  // ---------- 40 stained-glass ----------
  function initGlass() {
    S = { cells: [] };
    const w = innerWidth, h = innerHeight, cols = clamp(5 + Math.floor(params.density / 14), 6, 11), rows = clamp(4 + Math.floor(params.density / 20), 5, 9);
    const cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * ch, j = () => rand(-0.18, 0.18) * cw;
      S.cells.push({ pts: [[x + j(), y + j()], [x + cw + j(), y + j()], [x + cw + j(), y + ch + j()], [x + j(), y + ch + j()]], tint: Math.random(), ph: Math.random() * TAU });
    }
  }
  function drawGlass(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const c of S.cells) {
      const a = 0.04 + 0.05 * (0.5 + 0.5 * Math.sin(c.ph + t * 0.0008 * (0.5 + s)));
      poly(c.pts, rgba(c.tint < 0.5 ? p.accent : p.keyword, a), rgba(p.ink, 0.1), 1);
    }
  }

  // ---------- 41 root-strata ----------
  // A full underground slice: literal branching roots descend from the top
  // edge, splitting into finer forks as they cross wavy soil strata and
  // mineral pebbles; bright beads mark dark moisture drawn up the crowns.
  function initRootStrata() {
    S = { roots: [], strata: [], pebbles: [], t: 0 };
    const w = innerWidth, h = innerHeight;
    const n = clamp(4 + Math.floor(params.density / 12), 4, 8);
    const grow = (x, y, ang, len, depth, width) => {
      if (depth > 5 || len < 4) return;
      const x2 = x + Math.sin(ang) * len, y2 = y + Math.cos(ang) * len;
      S.roots.push({ x1: x, y1: y, x2, y2, d: depth, w: width, seed: rand(0, TAU) });
      const branches = depth < 2 ? 2 : (Math.random() < 0.58 ? 2 : 1);
      for (let i = 0; i < branches; i++) {
        const spread = (i - (branches - 1) / 2) * rand(0.45, 0.9) + rand(-0.22, 0.22);
        grow(x2, y2, clamp(ang + spread, -1.3, 1.3), len * rand(0.64, 0.82), depth + 1, width * 0.7);
      }
    };
    for (let i = 0; i < n; i++) {
      const x = w * ((i + 0.5) / n) + rand(-w * 0.06, w * 0.06);
      grow(x, -6, rand(-0.1, 0.1), (h * 0.2) * rand(0.85, 1.15), 0, 3.6 * sc());
    }
    const layers = clamp(params.layers + 1, 4, 8);
    for (let i = 0; i < layers; i++) S.strata.push({ y: h * (0.14 + (i / layers) * 0.8), amp: rand(6, 15), ph: rand(0, TAU), tint: i % 2 });
    const pn = clamp(Math.round(params.density * 0.9), 30, 90);
    for (let i = 0; i < pn; i++) S.pebbles.push({ x: Math.random() * w, y: Math.random() * h, r: rand(1.2, 3.4) * sc(), a: rand(0.05, 0.16) });
  }
  function drawRootStrata(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    // Underground wash: cooler and denser toward the bottom of the soil slice.
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgba(p.bg, 0));
    g.addColorStop(1, rgba(p.surface, 0.36));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // Sediment strata.
    for (const st of S.strata) {
      ctx.beginPath();
      for (let x = 0; x <= w + 12; x += 12) {
        const y = st.y + Math.sin(x * 0.008 + st.ph + t * 0.0002 * (0.4 + s)) * st.amp * sc();
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(st.tint ? p.accent : p.keyword, 0.1);
      ctx.lineWidth = 1.2; ctx.stroke();
    }
    for (const q of S.pebbles) circle(q.x, q.y, q.r, rgba(p.ink, q.a));
    // Branching roots reveal from crown to tips.
    const cycle = (t * 0.00034 * (0.4 + s)) % 1.45;
    const growP = clamp(cycle / 1.16, 0, 1);
    for (const r of S.roots) {
      const local = clamp((growP - r.d * 0.09) / 0.22, 0, 1);
      if (local <= 0) continue;
      const ex = r.x1 + (r.x2 - r.x1) * local, ey = r.y1 + (r.y2 - r.y1) * local;
      const sway = Math.sin(t * 0.001 * (0.4 + s) + r.seed) * 1.8 * sc();
      line(r.x1, r.y1, ex + sway, ey, rgba(r.d < 2 ? p.ink : p.keyword, 0.48 - r.d * 0.05), Math.max(1, r.w * (1 - r.d * 0.12)));
      if (local >= 1 && r.d >= 4) {
        circle(ex + sway, ey, 2.4 * sc(), rgba(p.keyword, 0.45 + 0.25 * Math.sin(t * 0.002 + r.seed)));
      }
    }
    // Dark moisture beads drawn up through the crowns.
    for (let i = 0; i < 5; i++) {
      const bx = w * ((i + 0.5) / 5), by = ((t * 0.03 * (0.4 + s) + i * 0.21) % 0.55) * h;
      glow(bx, by, 26 * sc(), p.keyword, 0.1);
    }
  }

  // ---------- 42 moire-rings ----------
  function initMoire() { S = { t: 0 }; }
  function drawMoire(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.002 * (0.4 + s);
    const cx1 = w * 0.5 + Math.cos(S.t) * 30, cy1 = h * 0.5 + Math.sin(S.t * 0.8) * 24;
    const cx2 = w * 0.5 + Math.cos(S.t + 2.1) * 60, cy2 = h * 0.5 + Math.sin(S.t * 0.9 + 1.2) * 48;
    const rings = clamp(10 + Math.floor(params.density / 5), 12, 30), R = Math.min(w, h) * 0.6 * sc();
    for (let i = 0; i < rings; i++) {
      const r = (i / rings) * R;
      circle(cx1, cy1, r, null, rgba(p.accent, 0.12), 1);
      circle(cx2, cy2, r, null, rgba(p.keyword, 0.12), 1);
    }
  }

  // ---------- 43 pixel-rain ----------
  function initPixelRain() {
    S = { cols: [] };
    const w = innerWidth, h = innerHeight, gap = clamp(22 - params.density * 0.08, 12, 20) * sc();
    const n = Math.ceil(w / gap);
    for (let i = 0; i < n; i++) S.cols.push({ x: i * gap, y: Math.random() * h, len: 3 + Math.floor(Math.random() * 8), vy: (1.5 + Math.random() * 3.5), tint: Math.random() });
    S.gap = gap;
  }
  function drawPixelRain(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    const gap = S.gap, sz = gap * 0.62;
    for (const c of S.cols) {
      c.y += c.vy * (0.4 + s);
      if (c.y - c.len * gap > h) { c.y = -gap; c.x = Math.floor(Math.random() * (w / gap)) * gap; }
      for (let k = 0; k < c.len; k++) {
        const yy = c.y - k * gap;
        if (yy < -gap || yy > h) continue;
        ctx.fillStyle = rgba(k === 0 ? p.keyword : (c.tint < 0.5 ? p.accent : p.keyword), k === 0 ? 0.55 : 0.22 * (1 - k / c.len));
        ctx.fillRect(c.x, yy, sz, sz);
      }
    }
  }

  // ---------- 44 ribbon-flow ----------
  function initRibbon() { S = { t: 0 }; }
  function drawRibbon(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.004 * (0.4 + s);
    const n = clamp(4 + Math.floor(params.layers || 4), 4, 8);
    for (let i = 0; i < n; i++) {
      const y0 = h * (0.2 + i * 0.1), amp = (40 + i * 18) * sc();
      ctx.beginPath(); ctx.moveTo(-20, y0);
      for (let x = 0; x <= w + 20; x += 14) {
        const y = y0 + Math.sin(x * 0.005 + S.t * (1 + i * 0.2) + i * 1.3) * amp + Math.sin(x * 0.011 - S.t + i) * amp * 0.3;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(i % 2 ? p.keyword : p.accent, 0.14 + (i % 3) * 0.05); ctx.lineWidth = (2 + (i % 4) * 1.4) * sc(); ctx.stroke();
    }
  }

  // ---------- 45 compass-rose ----------
  function initCompass() { S = { t: 0 }; }
  function drawCompass(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.0018 * (0.4 + s);
    const cx = w * 0.5, cy = h * 0.5, R = Math.min(w, h) * 0.34 * sc();
    ctx.save(); ctx.translate(cx, cy);
    circle(0, 0, R, null, rgba(p.accent, 0.16), 1.2);
    circle(0, 0, R * 0.72, null, rgba(p.accent, 0.1), 1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + S.t * 0.3, len = i % 2 ? R * 0.62 : R;
      const wdt = i % 2 ? 0.12 : 0.2;
      const tip = [Math.cos(a) * len, Math.sin(a) * len];
      const l = [Math.cos(a - wdt) * R * 0.22, Math.sin(a - wdt) * R * 0.22];
      const r = [Math.cos(a + wdt) * R * 0.22, Math.sin(a + wdt) * R * 0.22];
      poly([[0, 0], l, tip, r], rgba(i % 2 ? p.accent : p.keyword, i % 2 ? 0.1 : 0.18), rgba(i % 2 ? p.accent : p.keyword, 0.3), 1);
    }
    const na = -Math.PI / 2 + Math.sin(S.t * 1.4) * 0.5;
    line(0, 0, Math.cos(na) * R * 0.86, Math.sin(na) * R * 0.86, rgba(p.keyword, 0.55), 2.2);
    circle(0, 0, 4 * sc(), rgba(p.keyword, 0.6));
    ctx.restore();
  }

  // ---------- 46 fault-lines ----------
  function initFaults() {
    S = { cracks: [] };
    const w = innerWidth, h = innerHeight, n = clamp(5 + Math.floor(params.density / 12), 6, 14);
    for (let i = 0; i < n; i++) {
      const pts = [[Math.random() * w, Math.random() * h]]; let x = pts[0][0], y = pts[0][1], a = Math.random() * TAU;
      for (let k = 0; k < 12; k++) { a += rand(-0.7, 0.7); x += Math.cos(a) * (30 + Math.random() * 40) * sc(); y += Math.sin(a) * (30 + Math.random() * 40) * sc(); pts.push([x, y]); }
      S.cracks.push({ pts, ph: Math.random() * TAU, tint: Math.random() });
    }
  }
  function drawFaults(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    for (const c of S.cracks) {
      const a = 0.12 + 0.08 * Math.sin(t * 0.001 * (0.5 + s) + c.ph);
      ctx.beginPath(); ctx.moveTo(c.pts[0][0], c.pts[0][1]);
      for (let i = 1; i < c.pts.length; i++) ctx.lineTo(c.pts[i][0], c.pts[i][1]);
      ctx.strokeStyle = rgba(c.tint < 0.5 ? p.accent : p.keyword, a); ctx.lineWidth = 1.3; ctx.stroke();
      for (let i = 1; i < c.pts.length; i += 3) circle(c.pts[i][0], c.pts[i][1], 2.2 * sc(), rgba(p.keyword, 0.25));
    }
  }

  // ---------- 47 light-shafts ----------
  function initShafts() { S = { t: 0 }; }
  function drawShafts(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.005 * (0.4 + s);
    const n = clamp(4 + Math.floor(params.density / 14), 5, 11), a = ang() || -0.5;
    ctx.save(); ctx.translate(w * 0.5, h * 0.5); ctx.rotate(a);
    const span = Math.hypot(w, h) * 1.1;
    for (let i = 0; i < n; i++) {
      const x = -span + (i + 0.5) * (span * 2 / n) + Math.sin(S.t + i * 1.7) * 40;
      const bw = (18 + (i % 3) * 22) * sc();
      const g = ctx.createLinearGradient(x, 0, x + bw, 0);
      g.addColorStop(0, rgba(p.keyword, 0)); g.addColorStop(0.5, rgba(i % 2 ? p.keyword : p.accent, 0.1 + 0.04 * Math.sin(S.t * 2 + i))); g.addColorStop(1, rgba(p.keyword, 0));
      ctx.fillStyle = g; ctx.fillRect(x, -span, bw, span * 2);
    }
    ctx.restore();
  }

  // ---------- 48 orbit-trails ----------
  function initTrails() {
    S = { t: 0, p: [] };
    const n = clamp(3 + Math.floor(params.density / 14), 4, 9);
    for (let i = 0; i < n; i++) S.p.push({ r: 0.18 + i * 0.09, sp: 0.5 + Math.random() * 1.2, dir: i % 2 ? 1 : -1, ph: Math.random() * TAU, tint: Math.random() });
  }
  function drawTrails(t) {
    const w = innerWidth, h = innerHeight, p = pal(), s = spd(); clear(w, h);
    S.t += 0.004 * (0.4 + s);
    const cx = w * 0.5, cy = h * 0.5, R = Math.min(w, h) * 0.46 * sc();
    for (const q of S.p) {
      const rx = R * q.r, ry = rx * 0.55;
      ctx.strokeStyle = rgba(p.accent, 0.08); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0.3, 0, TAU); ctx.stroke();
      for (let k = 0; k < 14; k++) {
        const a = S.t * q.sp * q.dir + q.ph - k * 0.07;
        const x = cx + Math.cos(a) * rx * Math.cos(0.3) - Math.sin(a) * ry * Math.sin(0.3);
        const y = cy + Math.cos(a) * rx * Math.sin(0.3) + Math.sin(a) * ry * Math.cos(0.3);
        circle(x, y, (3.2 - k * 0.2) * sc(), rgba(q.tint < 0.5 ? p.keyword : p.accent, (1 - k / 14) * 0.55));
      }
    }
  }

  // ---------- pointer overlays ----------
  function resetCursorState() { cursorParticles = []; }

  function drawCursor(t) {
    if (!pointer.active) return;
    const w = innerWidth, h = innerHeight, p = pal(), px = pointer.x, py = pointer.y;
    const a = p.keyword, soft = mix(p.accent, p.ink, 0.5), s = spd(), k = intensity;
    ctx.save();
    if (cursorMode === 'magnetic-rift') {
      glow(px, py, 150 * k, a, 0.17 * k);
      for (let i = 0; i < 8; i++) {
        const ang = t * 0.0008 * (0.6 + s * 0.4) + i * (TAU / 8), dist = 28 + ((t * 0.02 + i * 17) % 68);
        circle(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, 1.6 * k, rgba(a, (1 - dist / 100) * 0.55));
      }
    } else if (cursorMode === 'prism-shift') {
      const cols = [a, soft, mix(a, { r: 130, g: 210, b: 255 }, 0.55)];
      for (let i = 0; i < 3; i++) {
        const off = (18 + i * 14) * k, ang = t * 0.0005 + i * (TAU / 3);
        glow(px + Math.cos(ang) * off, py + Math.sin(ang) * off, 96 * k, cols[i], 0.14 * k);
      }
    } else if (cursorMode === 'ember-wake') {
      for (let i = cursorParticles.length - 1; i >= 0; i--) {
        const q = cursorParticles[i]; q.x += q.vx; q.y += q.vy; q.vy -= 0.008; q.life -= q.decay * (0.55 + s * 0.45);
        if (q.life <= 0) { cursorParticles.splice(i, 1); continue; }
        glow(q.x, q.y, q.r * 4.2 * k, a, q.life * 0.6 * k);
      }
      glow(px, py, 70 * k, a, 0.13 * k);
    } else if (cursorMode === 'ink-repel') {
      circle(px, py, 54 * k, null, rgba(soft, 0.2 * k), 1);
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * TAU + t * 0.0004, dist = (30 + 30 * Math.abs(Math.sin(t * 0.0018 + i))) * k;
        circle(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, 1.7 * k, rgba(i % 2 ? a : soft, 0.5 * k));
      }
    } else if (cursorMode === 'spotlight-carve') {
      const g = ctx.createRadialGradient(px, py, 16, px, py, 290 * k);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0.58)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      circle(px, py, 88 * k, null, rgba(a, 0.18 * k), 1);
    } else if (cursorMode === 'parallax-tilt') {
      const nx = px / Math.max(1, w) - 0.5, ny = py / Math.max(1, h) - 0.5;
      const gx = w * 0.5 - nx * 130 * k, gy = h * 0.5 - ny * 96 * k;
      glow(gx, gy, 320 * k, a, 0.14 * k);
      circle(px, py, (22 + Math.abs(nx) * 16) * k, null, rgba(soft, 0.25 * k), 1);
    } else if (cursorMode === 'orbit-pull') {
      for (let i = 0; i < 3; i++) circle(px, py, (24 + i * 18) * k, null, rgba(a, 0.2 * k), 1);
      for (let i = 0; i < 2; i++) {
        const ang = t * 0.0012 * (i ? -1 : 1) * (0.5 + s * 0.5) + i * Math.PI;
        circle(px + Math.cos(ang) * 42 * k, py + Math.sin(ang) * 42 * k, 2.4 * k, rgba(i ? soft : a, 0.7 * k));
      }
    } else if (cursorMode === 'ripple-touch') {
      glow(px, py, 72 * k, a, 0.14 * k);
      for (let i = 0; i < 3; i++) {
        const radius = (12 + ((t * 0.035 * (0.5 + s) + i * 38) % 114)) * k;
        circle(px, py, radius, null, rgba(a, Math.max(0, (1 - radius / (126 * k)) * 0.55)), 1.5);
      }
    } else if (cursorMode === 'lens-focus') {
      glow(px, py, 120 * k, a, 0.12 * k);
      circle(px, py, 64 * k, null, rgba(a, 0.4 * k), 1.6);
      circle(px, py, 40 * k, null, rgba(soft, 0.25 * k), 1);
      line(px - 84 * k, py, px - 52 * k, py, rgba(a, 0.4 * k), 1.2);
      line(px + 52 * k, py, px + 84 * k, py, rgba(a, 0.4 * k), 1.2);
      line(px, py - 84 * k, px, py - 52 * k, rgba(a, 0.4 * k), 1.2);
      line(px, py + 52 * k, px, py + 84 * k, rgba(a, 0.4 * k), 1.2);
    } else if (cursorMode === 'shear-warp') {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * 26 * k, sh = Math.sin(t * 0.002 + i) * 18 * k;
        line(px - 120 * k + sh, py + off, px + 120 * k + sh, py + off, rgba(i % 2 ? a : soft, 0.18 * k), 1);
      }
      circle(px, py, 30 * k, null, rgba(a, 0.25 * k), 1);
    } else if (cursorMode === 'comet-tail') {
      for (let i = 0; i < 12; i++) {
        const ang = t * 0.001 + i * 0.35, dist = (i * 9) * k;
        circle(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, (4 - i * 0.25) * k, rgba(i % 2 ? a : soft, (1 - i / 12) * 0.4 * k));
      }
      glow(px, py, 60 * k, a, 0.2 * k);
    } else if (cursorMode === 'grid-snap') {
      const gap = 42 * k;
      const gx = Math.round(px / gap) * gap, gy = Math.round(py / gap) * gap;
      for (let i = -3; i <= 3; i++) {
        line(gx + i * gap, gy - 3 * gap, gx + i * gap, gy + 3 * gap, rgba(a, 0.12 * k), 1);
        line(gx - 3 * gap, gy + i * gap, gx + 3 * gap, gy + i * gap, rgba(a, 0.12 * k), 1);
      }
      circle(gx, gy, 6 * k, rgba(a, 0.5 * k));
    } else if (cursorMode === 'ink-bloom') {
      for (let i = 0; i < 4; i++) {
        const r = (20 + ((t * 0.02 + i * 24) % 96)) * k;
        circle(px, py, r, rgba(a, Math.max(0, 0.08 - r / (1400 * k))), rgba(a, 0.16 * k), 1);
      }
      glow(px, py, 80 * k, a, 0.14 * k);
    } else if (cursorMode === 'echo-rings') {
      for (let i = 0; i < 5; i++) {
        const r = (18 + i * 16 + Math.sin(t * 0.002 + i) * 4) * k;
        circle(px, py, r, null, rgba(i % 2 ? a : soft, (0.32 - i * 0.045) * k), 1.2);
      }
    } else if (cursorMode === 'crosshair') {
      line(px - 70 * k, py, px + 70 * k, py, rgba(a, 0.35 * k), 1.2);
      line(px, py - 70 * k, px, py + 70 * k, rgba(a, 0.35 * k), 1.2);
      circle(px, py, 26 * k, null, rgba(a, 0.35 * k), 1.2);
      for (let i = 0; i < 4; i++) {
        const ang = i * Math.PI / 2 + Math.PI / 4;
        line(px + Math.cos(ang) * 34 * k, py + Math.sin(ang) * 34 * k, px + Math.cos(ang) * 46 * k, py + Math.sin(ang) * 46 * k, rgba(soft, 0.3 * k), 1);
      }
    } else if (cursorMode === 'vortex-spin') {
      for (let arm = 0; arm < 3; arm++) {
        ctx.beginPath();
        for (let i = 0; i < 26; i++) {
          const ang = arm * (TAU / 3) + i * 0.22 + t * 0.0015 * (0.5 + s), r = i * 4.4 * k;
          const x = px + Math.cos(ang) * r, y = py + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(arm % 2 ? a : soft, 0.26 * k); ctx.lineWidth = 1.4; ctx.stroke();
      }
      glow(px, py, 46 * k, a, 0.18 * k);
    } else if (cursorMode === 'star-trail') {
      glow(px, py, 70 * k, a, 0.13 * k);
      for (let i = 0; i < 7; i++) {
        const ang = t * 0.0014 + i * 0.9, dist = i * 11 * k;
        circle(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, (2.6 - i * 0.28) * k, rgba(i % 2 ? a : soft, (1 - i / 8) * 0.5 * k));
      }
    } else if (cursorMode === 'thorns') {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * TAU + Math.sin(t * 0.001 + i) * 0.12, r = (18 + (i % 3) * 13) * k;
        line(px + Math.cos(ang) * r, py + Math.sin(ang) * r, px + Math.cos(ang) * (r + 16) * k, py + Math.sin(ang) * (r + 16) * k, rgba(i % 2 ? a : soft, 0.34 * k), 1.2);
      }
      circle(px, py, 12 * k, rgba(a, 0.18 * k));
    } else if (cursorMode === 'ink-quill') {
      const nx = px, ny = py, ang = -0.62 + Math.sin(t * 0.001) * 0.1;
      line(nx, ny, nx + Math.cos(ang) * 86 * k, ny + Math.sin(ang) * 86 * k, rgba(a, 0.5 * k), 2);
      for (let i = 0; i < 5; i++) {
        const rr = (20 + i * 9) * k;
        circle(nx + Math.cos(ang) * rr, ny + Math.sin(ang) * rr, 2.2 * k, rgba(soft, (1 - i / 6) * 0.42 * k));
      }
      glow(px, py, 54 * k, a, 0.14 * k);
    } else if (cursorMode === 'ripple-grid') {
      const gap = 36 * k, ox = Math.round(px / gap) * gap, oy = Math.round(py / gap) * gap;
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          const d = Math.hypot(i, j);
          const rr = Math.max(0, 1 - Math.abs(d - ((t * 0.0012) % 2)));
          if (rr > 0.05) circle(ox + i * gap, oy + j * gap, 2.4 * k, rgba(a, rr * 0.55 * k));
        }
      }
    } else if (cursorMode === 'petal-bloom') {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + t * 0.0004, rx = (22 + 6 * Math.sin(t * 0.001 + i)) * k;
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(ang) * rx, py + Math.sin(ang) * rx, 12 * k, 5 * k, ang, 0, TAU);
        ctx.fillStyle = rgba(i % 2 ? a : soft, 0.14 * k); ctx.fill();
      }
    } else if (cursorMode === 'halo-ring') {
      circle(px, py, (38 + 6 * Math.sin(t * 0.002)) * k, null, rgba(a, 0.42 * k), 1.6);
      circle(px, py, (58 + 4 * Math.cos(t * 0.0016)) * k, null, rgba(soft, 0.2 * k), 1);
      glow(px, py, 46 * k, a, 0.12 * k);
    } else if (cursorMode === 'compass-needle') {
      const ang = Math.atan2(pointer.y - innerHeight / 2, pointer.x - innerWidth / 2);
      line(px - Math.cos(ang) * 36 * k, py - Math.sin(ang) * 36 * k, px + Math.cos(ang) * 36 * k, py + Math.sin(ang) * 36 * k, rgba(a, 0.5 * k), 2.2);
      circle(px, py, 16 * k, null, rgba(soft, 0.34 * k), 1.2);
      circle(px + Math.cos(ang) * 36 * k, py + Math.sin(ang) * 36 * k, 3 * k, rgba(a, 0.8 * k));
    } else if (cursorMode === 'wave-pulse') {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        for (let j = 0; j <= 28; j++) {
          const x = px - 120 * k + j * (240 * k / 28);
          const y = py + Math.sin(j * 0.4 + t * 0.003 + i * 1.2) * (8 + i * 4) * k + (i - 1.5) * 12 * k;
          if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(i % 2 ? a : soft, 0.26 * k); ctx.lineWidth = 1.3; ctx.stroke();
      }
    } else if (cursorMode === 'brush-arc') {
      ctx.beginPath();
      ctx.arc(px, py, 66 * k, t * 0.001, t * 0.001 + Math.PI * 1.1);
      ctx.strokeStyle = rgba(a, 0.44 * k); ctx.lineWidth = 3 * k; ctx.stroke();
      circle(px + Math.cos(t * 0.001 + Math.PI * 1.1) * 66 * k, py + Math.sin(t * 0.001 + Math.PI * 1.1) * 66 * k, 4.5 * k, rgba(soft, 0.72 * k));
    } else if (cursorMode === 'prism-beam') {
      const ang = t * 0.0008;
      for (let i = 0; i < 5; i++) {
        const off = (i - 2) * 0.12;
        line(px, py, px + Math.cos(ang + off) * 150 * k, py + Math.sin(ang + off) * 150 * k, rgba(i % 2 ? a : soft, 0.24 * k), 1.3);
      }
      glow(px, py, 52 * k, a, 0.15 * k);
    } else if (cursorMode === 'shadow-echo') {
      for (let i = 1; i <= 4; i++) {
        circle(px + i * 5 * k, py + i * 4 * k, (26 + i * 4) * k, null, rgba(soft, (0.22 - i * 0.04) * k), 1.2);
      }
      circle(px, py, 8 * k, rgba(a, 0.4 * k));
    } else if (cursorMode === 'diamond-frame') {
      const r = 44 * k;
      poly([[px, py - r], [px + r, py], [px, py + r], [px - r, py]], null, rgba(a, 0.46 * k), 1.5);
      poly([[px, py - r * 0.55], [px + r * 0.55, py], [px, py + r * 0.55], [px - r * 0.55, py]], rgba(soft, 0.12 * k), rgba(soft, 0.28 * k), 1);
    } else if (cursorMode === 'node-link') {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + t * 0.0006, rr = (34 + (i % 2) * 16) * k;
        pts.push([px + Math.cos(ang) * rr, py + Math.sin(ang) * rr]);
      }
      for (let i = 0; i < pts.length; i++) {
        const n = pts[(i + 1) % pts.length];
        line(pts[i][0], pts[i][1], n[0], n[1], rgba(a, 0.22 * k), 1);
        circle(pts[i][0], pts[i][1], 2.8 * k, rgba(i % 2 ? a : soft, 0.66 * k));
      }
      circle(px, py, 7 * k, rgba(a, 0.42 * k));
    } else if (cursorMode === 'twin-orbit') {
      const ang = t * 0.0016 * (0.5 + s * 0.5);
      for (let i = 0; i < 2; i++) {
        const a2 = ang + i * Math.PI, x = px + Math.cos(a2) * 40 * k, y = py + Math.sin(a2) * 22 * k;
        glow(x, y, 40 * k, i ? soft : a, 0.18 * k);
        circle(x, y, 4 * k, rgba(i ? soft : a, 0.7 * k));
      }
      circle(px, py, 54 * k, null, rgba(a, 0.14 * k), 1);
    } else if (cursorMode === 'feather-fan') {
      for (let i = 0; i < 7; i++) {
        const ang = -0.7 + i * 0.23 + Math.sin(t * 0.001) * 0.06;
        line(px, py, px + Math.cos(ang) * 64 * k, py + Math.sin(ang) * 64 * k, rgba(i % 2 ? a : soft, 0.3 * k), 1.2);
      }
      glow(px, py, 40 * k, a, 0.12 * k);
    } else if (cursorMode === 'spark-fan') {
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * TAU + Math.sin(t * 0.0012) * 0.2, r1 = 16 * k, r2 = (30 + (i % 3) * 14) * k;
        line(px + Math.cos(ang) * r1, py + Math.sin(ang) * r1, px + Math.cos(ang) * r2, py + Math.sin(ang) * r2, rgba(i % 2 ? a : soft, 0.4 * k), 1.1);
      }
    } else if (cursorMode === 'clock-hands') {
      circle(px, py, 42 * k, null, rgba(soft, 0.22 * k), 1.2);
      line(px, py, px, py - 26 * k, rgba(a, 0.52 * k), 2);
      line(px, py, px + Math.cos(t * 0.0012) * 32 * k, py + Math.sin(t * 0.0012) * 32 * k, rgba(a, 0.46 * k), 1.6);
      circle(px, py, 3 * k, rgba(a, 0.7 * k));
    } else if (cursorMode === 'pixel-cursor') {
      const gap = 10 * k, ox = Math.round(px / gap) * gap, oy = Math.round(py / gap) * gap;
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          if (Math.abs(i) + Math.abs(j) > 3) continue;
          const v = (Math.sin(t * 0.003 + i * 1.7 + j * 2.1) + 1) / 2;
          ctx.fillStyle = rgba(v > 0.5 ? a : soft, 0.16 + v * 0.22);
          ctx.fillRect(ox + i * gap - 2 * k, oy + j * gap - 2 * k, 4 * k, 4 * k);
        }
      }
    } else if (cursorMode === 'lissajous') {
      for (let i = 0; i < 26; i++) {
        const u = t * 0.0007 + i * 0.09;
        circle(px + Math.sin(u * 2) * 42 * k, py + Math.sin(u * 3) * 34 * k, 2 * k, rgba(i % 2 ? a : soft, (1 - i / 30) * 0.44 * k));
      }
    } else if (cursorMode === 'beam-cross') {
      line(px - 60 * k, py, px + 60 * k, py, rgba(a, 0.34 * k), 1.4);
      line(px, py - 60 * k, px, py + 60 * k, rgba(soft, 0.34 * k), 1.4);
      line(px - 42 * k, py - 42 * k, px + 42 * k, py + 42 * k, rgba(a, 0.2 * k), 1);
      glow(px, py, 48 * k, a, 0.14 * k);
    } else if (cursorMode === 'cascade-dots') {
      for (let i = 0; i < 8; i++) {
        const u = ((t * 0.001 + i * 0.09) % 1);
        circle(px + (i - 3.5) * 13 * k, py - 44 * k + u * 88 * k, 2.4 * k, rgba(i % 2 ? a : soft, (1 - u) * 0.55 * k));
      }
    } else if (cursorMode === 'spiral-dust') {
      for (let i = 0; i < 20; i++) {
        const ang = i * 0.55 + t * 0.001, r = (6 + i * 2.8) * k;
        circle(px + Math.cos(ang) * r, py + Math.sin(ang) * r, 1.6 * k, rgba(i % 2 ? a : soft, (1 - i / 22) * 0.42 * k));
      }
    } else if (cursorMode === 'static-burst') {
      for (let i = 0; i < 16; i++) {
        const ang = i * 2.399 + t * 0.0012, r = (12 + ((i * 37 + t * 0.02) % 44)) * k;
        circle(px + Math.cos(ang) * r, py + Math.sin(ang) * r, 1.2 * k, rgba(a, 0.34 * k));
      }
      glow(px, py, 40 * k, a, 0.1 * k);
    } else if (cursorMode === 'ember-fan') {
      for (let i = 0; i < 9; i++) {
        const ang = -0.8 + i * 0.2 + Math.sin(t * 0.001 + i) * 0.05;
        const r = (22 + ((t * 0.04 + i * 13) % 38)) * k;
        circle(px + Math.cos(ang) * r, py + Math.sin(ang) * r, (2.4 - i * 0.12) * k, rgba(i % 2 ? a : soft, 0.36 * k));
      }
    } else if (cursorMode === 'bar-meter') {
      for (let i = 0; i < 7; i++) {
        const hgt = (10 + 26 * Math.abs(Math.sin(t * 0.002 + i * 0.7))) * k;
        ctx.fillStyle = rgba(i % 2 ? a : soft, 0.32 * k);
        ctx.fillRect(px - 48 * k + i * 14 * k, py - hgt / 2, 8 * k, hgt);
      }
    } else if (cursorMode === 'crescent-sheen') {
      ctx.beginPath();
      ctx.arc(px, py, 44 * k, t * 0.001, t * 0.001 + Math.PI * 1.4);
      ctx.arc(px + 12 * k, py - 8 * k, 36 * k, t * 0.001 + Math.PI * 1.4, t * 0.001, true);
      ctx.closePath();
      ctx.fillStyle = rgba(a, 0.16 * k); ctx.fill();
      circle(px, py, 50 * k, null, rgba(soft, 0.16 * k), 1);
    } else if (cursorMode === 'radar-sweep') {
      const ang = t * 0.0022;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 66 * k, ang, ang + 0.5); ctx.closePath();
      ctx.fillStyle = rgba(a, 0.14 * k); ctx.fill();
      circle(px, py, 66 * k, null, rgba(soft, 0.2 * k), 1);
      circle(px + Math.cos(ang) * 44 * k, py + Math.sin(ang) * 44 * k, 3 * k, rgba(a, 0.72 * k));
    } else if (cursorMode === 'fold-ribbon') {
      for (let i = 0; i < 3; i++) {
        const off = (i - 1) * 20 * k;
        ctx.beginPath();
        ctx.moveTo(px - 56 * k, py + off);
        ctx.quadraticCurveTo(px, py + off - 24 * k, px + 56 * k, py + off);
        ctx.strokeStyle = rgba(i % 2 ? a : soft, 0.3 * k); ctx.lineWidth = 2 * k; ctx.stroke();
      }
    } else if (cursorMode === 'lens-prism') {
      const cols = [a, soft, mix(a, { r: 120, g: 220, b: 255 }, 0.5)];
      for (let i = 0; i < 3; i++) {
        circle(px, py, (46 + i * 8) * k, null, rgba(cols[i], 0.28 * k), 1.4);
      }
      line(px - 70 * k, py, px + 70 * k, py, rgba(soft, 0.22 * k), 1);
    } else if (cursorMode === 'constellation-pin') {
      const pts = [];
      for (let i = 0; i < 7; i++) {
        const ang = i * 1.1 + t * 0.0005, r = (20 + (i % 3) * 15) * k;
        pts.push([px + Math.cos(ang) * r, py + Math.sin(ang) * r]);
      }
      for (let i = 0; i < pts.length - 1; i++) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], rgba(a, 0.22 * k), 1);
      for (const pt of pts) circle(pt[0], pt[1], 2.4 * k, rgba(a, 0.6 * k));
    } else if (cursorMode === 'hex-cell') {
      const r = 24 * k;
      for (let ring = 0; ring < 2; ring++) {
        for (let i = 0; i < 6; i++) {
          const ang = i * (TAU / 6) + ring * Math.PI / 6 + t * 0.0004;
          const cx2 = px + Math.cos(ang) * (ring + 1) * 26 * k, cy2 = py + Math.sin(ang) * (ring + 1) * 26 * k;
          ctx.beginPath();
          for (let j = 0; j < 6; j++) {
            const a2 = j * (TAU / 6);
            const hx = cx2 + Math.cos(a2) * r * 0.46, hy = cy2 + Math.sin(a2) * r * 0.46;
            if (j === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.strokeStyle = rgba(ring ? soft : a, 0.2 * k); ctx.lineWidth = 1; ctx.stroke();
        }
      }
      circle(px, py, 4 * k, rgba(a, 0.6 * k));
    } else if (cursorMode === 'drip-trail') {
      for (let i = 0; i < 8; i++) {
        const u = ((t * 0.0008 + i * 0.13) % 1);
        circle(px + Math.sin(i * 2.3) * 12 * k, py + u * 64 * k, (3.2 - u * 2.2) * k, rgba(i % 2 ? a : soft, (1 - u) * 0.44 * k));
      }
      glow(px, py, 34 * k, a, 0.12 * k);
    }
    ctx.restore();
  }

  const inits = {
    'embers': initEmbers, 'cosmic-dust': initCosmic, 'aurora-pulse': initAurora, 'geometric-void': initGeom,
    'rain-streaks': initRain, 'orbit-rings': initOrbit, 'signal-shutter': initShutter, 'grid-pulse': initGrid,
    'nebula-bloom': initNebula, 'tide-lines': initTide, 'spark-rain': initSpark, 'eclipse-glow': initEclipse,
    'horizon-bars': initHorizon, 'concentric-arcs': initArcs, 'diagonal-hatch': initHatch, 'dot-matrix': initDots,
    'topographic': initTopo, 'sunburst-rays': initSunburst, 'bokeh-field': initBokeh, 'muted-waveform': initWave,
    'constellation-web': initConstellation, 'ripples': initRipples, 'prism-shards': initPrism, 'vertical-bars': initBars,
    'debt-ledger': initDebt, 'root-sprout': initSprout, 'ink-splatter': initInk, 'paper-fibers': initFibers,
    'halftone-gradient': initHalftone, 'circuit-traces': initCircuit, 'mountain-ridges': initRidges, 'city-skyline': initCity,
    'clock-ticks': initClock, 'woven-lines': initWoven, 'radial-burst': initBurst, 'wave-mesh': initMesh,
    'falling-blocks': initBlocks, 'starfield-drift': initStarfield, 'smoke-plumes': initSmoke, 'stained-glass': initGlass,
    'root-strata': initRootStrata, 'moire-rings': initMoire, 'pixel-rain': initPixelRain, 'ribbon-flow': initRibbon,
    'compass-rose': initCompass, 'fault-lines': initFaults, 'light-shafts': initShafts, 'orbit-trails': initTrails
  };
  const draws = {
    'embers': drawEmbers, 'cosmic-dust': drawCosmic, 'aurora-pulse': drawAurora, 'geometric-void': drawGeom,
    'rain-streaks': drawRain, 'orbit-rings': drawOrbit, 'signal-shutter': drawShutter, 'grid-pulse': drawGrid,
    'nebula-bloom': drawNebula, 'tide-lines': drawTide, 'spark-rain': drawSpark, 'eclipse-glow': drawEclipse,
    'horizon-bars': drawHorizon, 'concentric-arcs': drawArcs, 'diagonal-hatch': drawHatch, 'dot-matrix': drawDots,
    'topographic': drawTopo, 'sunburst-rays': drawSunburst, 'bokeh-field': drawBokeh, 'muted-waveform': drawWave,
    'constellation-web': drawConstellation, 'ripples': drawRipples, 'prism-shards': drawPrism, 'vertical-bars': drawBars,
    'debt-ledger': drawDebt, 'root-sprout': drawSprout, 'ink-splatter': drawInk, 'paper-fibers': drawFibers,
    'halftone-gradient': drawHalftone, 'circuit-traces': drawCircuit, 'mountain-ridges': drawRidges, 'city-skyline': drawCity,
    'clock-ticks': drawClock, 'woven-lines': drawWoven, 'radial-burst': drawBurst, 'wave-mesh': drawMesh,
    'falling-blocks': drawBlocks, 'starfield-drift': drawStarfield, 'smoke-plumes': drawSmoke, 'stained-glass': drawGlass,
    'root-strata': drawRootStrata, 'moire-rings': drawMoire, 'pixel-rain': drawPixelRain, 'ribbon-flow': drawRibbon,
    'compass-rose': drawCompass, 'fault-lines': drawFaults, 'light-shafts': drawShafts, 'orbit-trails': drawTrails
  };

  function cancelLoop() {
    rafToken++;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function loop(ts, token) {
    if (!running || token !== rafToken) return;
    const draw = draws[sceneName];
    if (draw) draw(ts || 0);
    if (pointer.active && !reduced) drawCursor(ts || 0);
    raf = requestAnimationFrame((t) => loop(t, token));
  }

  function setScene(name, newPalette, newParams, interaction, band) {
    if (newPalette) palette = newPalette;
    if (newParams) {
      params = {
        density: clamp(Number(newParams.density) || 60, 10, 140),
        speed: clamp(Number(newParams.speed) || 0.75, 0.1, 3),
        scale: clamp(Number(newParams.scale) || 1, 0.4, 2.2),
        angle: clamp(Number(newParams.angle) || 0, -180, 180),
        layers: clamp(Number(newParams.layers) || 4, 2, 8)
      };
    }
    if (interaction) {
      cursorMode = CURSOR_MODES.indexOf(interaction.cursorMode) >= 0 ? interaction.cursorMode : 'magnetic-rift';
      intensity = clamp(Number(interaction.intensity) || 1, 0.4, 1.8);
    }
    resetCursorState();
    cancelLoop();
    sceneName = name;
    S = {};
    if (inits[name]) inits[name]();
    running = !reduced;
    if (running) {
      const token = rafToken;
      raf = requestAnimationFrame((t) => loop(t, token));
    } else {
      clear(innerWidth, innerHeight);
    }
  }

  window.CanvasEngine = {
    setScene,
    setEffect(name, newPalette, newParams, newCursorMode) {
      setScene(name, newPalette, newParams, { cursorMode: newCursorMode || cursorMode, intensity: 1 });
    },
    setPalette(p) { palette = p; },
    setPointer(x, y) {
      const active = x > -9000 && y > -9000;
      if (active && pointer.active && cursorMode === 'ember-wake') {
        const dx = x - pointer.x, dy = y - pointer.y;
        if (Math.hypot(dx, dy) > 0.6 && cursorParticles.length < 64) {
          cursorParticles.push({ x, y, vx: -dx * 0.07 + rand(-0.45, 0.45), vy: -dy * 0.07 + rand(-0.45, 0.45), r: rand(1.2, 2.7), life: 1, decay: rand(0.018, 0.036) });
        }
      }
      pointer.x = x; pointer.y = y; pointer.active = active;
    },
    stop() { running = false; cancelLoop(); },
    getSceneNames() { return Object.keys(draws); },
    getCursorModes() { return CURSOR_MODES.slice(); },
    resize
  };
})();
