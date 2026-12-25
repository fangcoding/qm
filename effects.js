// Canvas background engine with 12 distinct scenes and 8 pointer modes.
(function () {
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  const TAU = Math.PI * 2;
  const INK = { r: 245, g: 241, b: 232 };

  const CURSOR_MODES = [
    'magnetic-rift', 'prism-shift', 'ember-wake', 'ink-repel',
    'spotlight-carve', 'parallax-tilt', 'orbit-pull', 'ripple-touch'
  ];

  let raf = null;
  let rafToken = 0;
  let effect = null;
  let palette = { bg: '#0a0a0f', surface: '#13131a', accent: '#d4af37' };
  let params = { density: 60, speed: 0.75 };
  let cursorMode = 'magnetic-rift';
  let particles = [];
  let cursorParticles = [];
  let running = false;
  let pointer = { x: -9999, y: -9999, active: false };
  let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function rand(lo, hi) { return lo + Math.random() * (hi - lo); }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(c, alpha) {
    return `rgba(${c.r},${c.g},${c.b},${alpha})`;
  }
  function mixRgb(c1, c2, t) {
    return {
      r: Math.round(c1.r + (c2.r - c1.r) * t),
      g: Math.round(c1.g + (c2.g - c1.g) * t),
      b: Math.round(c1.b + (c2.b - c1.b) * t)
    };
  }

  // ---------- embers ----------
  function initEmbers() {
    particles = [];
    const n = clamp(Math.round(params.density + 16), 20, 130);
    for (let i = 0; i < n; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: window.innerHeight + Math.random() * 100,
        r: 1 + Math.random() * 2.5,
        vy: -(0.35 + Math.random() * 1.25),
        vx: (Math.random() - 0.5) * 0.6,
        life: Math.random(),
        flicker: Math.random() * TAU
      });
    }
  }
  function drawEmbers(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const a = hexToRgb(palette.accent);
    const sp = params.speed;
    for (const p of particles) {
      p.x += p.vx + Math.sin(t * 0.001 * sp + p.flicker) * 0.3;
      p.y += p.vy * (0.55 + sp * 0.55);
      p.life += 0.004 * (0.6 + sp);
      p.flicker += 0.05 * sp;
      if (p.y < -20 || p.life > 1) {
        p.x = Math.random() * w;
        p.y = h + Math.random() * 60;
        p.life = 0;
      }
      const alpha = (1 - p.life) * 0.85;
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      grad.addColorStop(0, rgba(a, alpha));
      grad.addColorStop(1, rgba(a, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 4, 0, TAU);
      ctx.fill();
    }
  }

  // ---------- cosmic-dust ----------
  function initCosmic() {
    particles = [];
    const n = clamp(Math.round(40 + params.density * 1.15), 40, 150);
    for (let i = 0; i < n; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 0.5 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        tw: Math.random() * TAU
      });
    }
  }
  function drawCosmic(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const a = hexToRgb(palette.accent);
    const sp = params.speed;
    const linkDist = 100 + params.density * 0.35;
    ctx.lineWidth = 1;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const d = Math.hypot(dx, dy);
        if (d < linkDist) {
          ctx.strokeStyle = rgba(a, (1 - d / linkDist) * 0.22);
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
    for (const p of particles) {
      p.x += p.vx * (0.4 + sp);
      p.y += p.vy * (0.4 + sp);
      p.tw += 0.02 * (0.5 + sp);
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
      const alpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(p.tw));
      ctx.fillStyle = rgba(a, alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TAU);
      ctx.fill();
    }
  }

  // ---------- aurora-pulse ----------
  let auroraT = 0;
  function initAurora() { auroraT = 0; }
  function drawAurora(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const sp = params.speed;
    auroraT += 0.0035 * (0.4 + sp);
    const a = hexToRgb(palette.accent);
    const b = hexToRgb(palette.surface);
    const bands = clamp(2 + Math.floor(params.density / 28), 2, 5);
    const amp = 36 + params.density * 0.45;
    for (let i = 0; i < bands; i++) {
      const yBase = h * (0.2 + (i / bands) * 0.56);
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 10) {
        const y = yBase
          + Math.sin(x * 0.003 + auroraT * (1 + i * 0.4) + i * 1.7) * amp * 0.45
          + Math.sin(auroraT * 0.7 + i) * 30;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, yBase - 90, 0, h);
      grad.addColorStop(0, rgba(a, Math.max(0.05, 0.2 - i * 0.03)));
      grad.addColorStop(1, rgba(b, 0));
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }

  // ---------- geometric-void ----------
  let shapes = [];
  function initGeom() {
    shapes = [];
    const n = clamp(Math.floor(params.density / 3.2), 8, 28);
    for (let i = 0; i < n; i++) {
      shapes.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: 20 + Math.random() * (40 + params.density * 0.3),
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 0.02,
        sides: 3 + Math.floor(Math.random() * 4),
        phase: Math.random() * TAU
      });
    }
  }
  function drawGeom(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const a = hexToRgb(palette.accent);
    const sp = params.speed;
    for (const s of shapes) {
      s.rot += s.vrot * (0.4 + sp);
      s.phase += 0.01 * (0.5 + sp);
      const pulse = 1 + 0.15 * Math.sin(s.phase);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.strokeStyle = rgba(a, 0.34);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < s.sides; i++) {
        const ang = (i / s.sides) * TAU;
        const r = s.size * pulse;
        const x = Math.cos(ang) * r;
        const y = Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---------- rain-streaks ----------
  let rainDrops = [];
  function initRain() {
    rainDrops = [];
    const w = window.innerWidth, h = window.innerHeight;
    const n = clamp(Math.round(34 + params.density * 1.45), 40, 170);
    for (let i = 0; i < n; i++) {
      const layer = Math.random();
      rainDrops.push({
        x: Math.random() * w * 1.2,
        y: Math.random() * (h + 120) - 120,
        layer,
        len: 12 + layer * 26,
        vy: 6 + layer * 10
      });
    }
  }
  function drawRain(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const a = hexToRgb(palette.accent);
    const sp = params.speed;
    ctx.lineCap = 'round';
    for (const p of rainDrops) {
      const vy = p.vy * (0.45 + sp * 0.65);
      const vx = -vy * 0.2;
      p.x += vx;
      p.y += vy;
      if (p.y > h + 40) {
        p.y = -p.len - rand(0, 90);
        p.x = rand(-10, w * 1.15);
      }
      if (p.x < -40) p.x = w + 30;
      ctx.strokeStyle = rgba(a, 0.12 + p.layer * 0.3);
      ctx.lineWidth = 0.8 + p.layer * 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - vx * (p.len / Math.max(1, vy)) * 2.4, p.y - p.len);
      ctx.stroke();
    }
  }

  // ---------- orbit-rings ----------
  let orbitT = 0;
  function initOrbit() { orbitT = 0; }
  function drawOrbit(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const sp = params.speed;
    const a = hexToRgb(palette.accent);
    orbitT += 0.002 * (0.4 + sp);
    const base = Math.min(w, h) * 0.86;
    const rings = clamp(3 + Math.floor(params.density / 25), 3, 7);
    const nodes = clamp(Math.floor(params.density / 16), 3, 6);
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < rings; i++) {
      const rx = base * (0.16 + i * 0.09);
      const ry = rx * (0.34 + 0.1 * Math.sin(orbitT * 0.9 + i * 1.3));
      const dir = i % 2 ? 1 : -1;
      ctx.save();
      ctx.rotate(dir * orbitT * (0.6 + i * 0.16) + i * 0.55);
      ctx.strokeStyle = rgba(a, Math.max(0.08, 0.22 - i * 0.018));
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.stroke();
      for (let j = 0; j < nodes; j++) {
        const ang = orbitT * (1.1 + i * 0.18) * dir + (j / nodes) * TAU;
        const px = Math.cos(ang) * rx;
        const py = Math.sin(ang) * ry;
        ctx.fillStyle = rgba(a, 0.42 + 0.12 * (j % 2));
        ctx.beginPath();
        ctx.arc(px, py, 1.4 + (j % 3) * 0.7, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- ash-drift ----------
  let ash = [];
  function initAsh() {
    ash = [];
    const w = window.innerWidth, h = window.innerHeight;
    const n = clamp(Math.round(params.density + 10), 24, 124);
    for (let i = 0; i < n; i++) {
      ash.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 2.1,
        vx: rand(-0.5, 0.25),
        vy: rand(-0.12, 0.34),
        phase: Math.random() * TAU,
        sway: rand(0.25, 0.85)
      });
    }
  }
  function drawAsh(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const a = hexToRgb(palette.accent);
    const sp = params.speed;
    for (const p of ash) {
      p.x += p.vx * (0.3 + sp * 0.5) + Math.sin(t * 0.0008 * sp + p.phase) * 0.35 * p.sway;
      p.y += p.vy * (0.25 + sp * 0.5);
      if (p.x < -10) p.x = w + 8; if (p.x > w + 10) p.x = -8;
      if (p.y < -10) p.y = h + 8; if (p.y > h + 10) p.y = -8;
      const tw = 0.5 + 0.5 * Math.sin(p.phase + t * 0.001 * (0.5 + sp));
      ctx.fillStyle = rgba(a, 0.12 + tw * 0.3);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(INK, 0.06 + tw * 0.1);
      ctx.beginPath();
      ctx.arc(p.x - p.r * 0.2, p.y - p.r * 0.2, p.r * 0.5, 0, TAU);
      ctx.fill();
    }
  }

  // ---------- grid-pulse ----------
  let gridT = 0;
  function initGrid() { gridT = 0; }
  function drawGrid(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const sp = params.speed;
    const a = hexToRgb(palette.accent);
    gridT += 0.008 * (0.35 + sp);
    const spacing = clamp(74 - params.density * 0.36, 34, 66);
    const cx = w * 0.5, cy = h * 0.5;
    const span = Math.hypot(w, h) * 0.55;
    const pulseA = (gridT * 150) % span;
    const pulseB = (pulseA + span * 0.5) % span;
    const xOff = ((w * 0.5) % spacing);
    const yOff = ((h * 0.5) % spacing);
    ctx.lineWidth = 1;
    for (let x = -spacing + xOff; x <= w + spacing; x += spacing) {
      const d = Math.abs(x - cx);
      const p = Math.exp(-Math.pow((d - pulseA) / 58, 2)) + 0.55 * Math.exp(-Math.pow((d - pulseB) / 46, 2));
      ctx.strokeStyle = rgba(a, 0.055 + p * 0.34);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = -spacing + yOff; y <= h + spacing; y += spacing) {
      const d = Math.abs(y - cy);
      const p = Math.exp(-Math.pow((d - pulseA) / 58, 2)) + 0.55 * Math.exp(-Math.pow((d - pulseB) / 46, 2));
      ctx.strokeStyle = rgba(a, 0.055 + p * 0.34);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  // ---------- nebula-bloom ----------
  let blobs = [];
  let nebulaT = 0;
  function initNebula() {
    blobs = [];
    nebulaT = 0;
    const w = window.innerWidth, h = window.innerHeight;
    const n = clamp(4 + Math.floor(params.density / 14), 4, 10);
    for (let i = 0; i < n; i++) {
      blobs.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 130 + Math.random() * Math.min(w, h) * 0.26,
        tint: Math.random(),
        phase: Math.random() * TAU,
        vx: rand(-0.14, 0.14),
        vy: rand(-0.12, 0.12)
      });
    }
  }
  function drawNebula(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const sp = params.speed;
    const a = hexToRgb(palette.accent);
    const soft = mixRgb(a, INK, 0.45);
    nebulaT += 0.004 * (0.35 + sp);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of blobs) {
      b.x += b.vx * (0.4 + sp);
      b.y += b.vy * (0.4 + sp);
      if (b.x < -b.r) b.x = w + b.r; if (b.x > w + b.r) b.x = -b.r;
      if (b.y < -b.r) b.y = h + b.r; if (b.y > h + b.r) b.y = -b.r;
      const pulse = 1 + 0.16 * Math.sin(nebulaT + b.phase);
      const r = b.r * pulse;
      const col = b.tint < 0.55 ? a : soft;
      const alpha = 0.075 + 0.045 * (0.5 + 0.5 * Math.sin(nebulaT * 1.3 + b.phase));
      const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      grad.addColorStop(0, rgba(col, alpha));
      grad.addColorStop(0.5, rgba(col, alpha * 0.38));
      grad.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = grad;
      ctx.fillRect(b.x - r, b.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  // ---------- tide-lines ----------
  let tideT = 0;
  function initTide() { tideT = 0; }
  function drawTide(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const sp = params.speed;
    const a = hexToRgb(palette.accent);
    tideT += 0.003 * (0.4 + sp);
    const lines = clamp(5 + Math.floor(params.density / 12), 5, 12);
    for (let i = 0; i < lines; i++) {
      const k = i / (lines - 1);
      const baseY = h * (0.2 + k * 0.64);
      const amp = 10 + (i % 4) * 5 + params.density * 0.13;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const y = baseY
          + Math.sin(x * 0.006 + tideT * (1.2 + i * 0.12) + i * 0.8) * amp
          + Math.sin(x * 0.013 - tideT * 1.7 + i * 0.4) * amp * 0.35;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(a, 0.08 + k * 0.24);
      ctx.lineWidth = 1 + (i % 3) * 0.35;
      ctx.stroke();
    }
  }

  // ---------- spark-rain ----------
  let sparks = [];
  function initSpark() {
    sparks = [];
    const w = window.innerWidth, h = window.innerHeight;
    const n = clamp(Math.round(params.density * 1.05 + 8), 20, 110);
    for (let i = 0; i < n; i++) {
      const layer = Math.random();
      sparks.push({
        x: Math.random() * w,
        y: Math.random() * (h + 120) - 120,
        r: 1 + layer * 1.8,
        vy: 3.2 + layer * 4.2,
        vx: rand(-0.45, 0.45),
        len: 9 + layer * 20,
        tw: Math.random() * TAU,
        life: Math.random()
      });
    }
  }
  function drawSpark(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const a = hexToRgb(palette.accent);
    const soft = mixRgb(a, INK, 0.55);
    const sp = params.speed;
    ctx.lineCap = 'round';
    for (const p of sparks) {
      p.x += p.vx;
      p.y += p.vy * (0.45 + sp * 0.65);
      p.tw += 0.09 * (0.5 + sp);
      p.life += 0.007 * (0.5 + sp);
      if (p.y > h + 30 || p.life > 1) {
        p.x = Math.random() * w;
        p.y = rand(-90, -10);
        p.life = 0;
      }
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(p.tw));
      const len = p.len * (0.7 + sp * 0.35);
      const grad = ctx.createLinearGradient(p.x, p.y, p.x - p.vx * 3, p.y - len);
      grad.addColorStop(0, rgba(soft, 0.7 * tw));
      grad.addColorStop(1, rgba(a, 0));
      ctx.strokeStyle = grad;
      ctx.lineWidth = p.r * 0.85;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 3, p.y - len);
      ctx.stroke();
      ctx.fillStyle = rgba(soft, 0.55 * tw);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.72, 0, TAU);
      ctx.fill();
    }
  }

  // ---------- eclipse-glow ----------
  let eclipseT = 0;
  function initEclipse() { eclipseT = 0; }
  function drawEclipse(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const sp = params.speed;
    const a = hexToRgb(palette.accent);
    const bg = hexToRgb(palette.bg);
    const bright = mixRgb(a, INK, 0.42);
    eclipseT += 0.004 * (0.4 + sp);
    const cx = w * 0.74, cy = h * 0.27;
    const R = Math.min(w, h) * clamp(0.125 + params.density * 0.0007, 0.125, 0.2);

    const halo = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 4.4);
    halo.addColorStop(0, rgba(a, 0.36));
    halo.addColorStop(0.32, rgba(a, 0.12));
    halo.addColorStop(1, rgba(a, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(cx - R * 4.5, cy - R * 4.5, R * 9, R * 9);

    const rays = clamp(12 + Math.floor(params.density / 4), 14, 36);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(eclipseT * 0.4);
    ctx.strokeStyle = rgba(a, 0.2);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < rays; i++) {
      const ang = (i / rays) * TAU;
      const len = R * (1.16 + 0.16 * Math.sin(eclipseT * 2 + i * 1.7));
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * R * 1.05, Math.sin(ang) * R * 1.05);
      ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = rgba(bright, 0.82);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();

    ctx.fillStyle = `rgb(${bg.r},${bg.g},${bg.b})`;
    ctx.beginPath();
    ctx.arc(cx, cy, R - 1.2, 0, TAU);
    ctx.fill();
  }

  // ---------- pointer overlays ----------
  function resetCursorState() {
    cursorParticles = [];
  }

  function drawCursor(t) {
    if (!pointer.active) return;
    const w = window.innerWidth, h = window.innerHeight;
    const px = pointer.x, py = pointer.y;
    const a = hexToRgb(palette.accent);
    const soft = mixRgb(a, INK, 0.5);
    const sp = params.speed;
    ctx.save();

    if (cursorMode === 'magnetic-rift') {
      const g = ctx.createRadialGradient(px, py, 0, px, py, 150);
      g.addColorStop(0, rgba(a, 0.17));
      g.addColorStop(1, rgba(a, 0));
      ctx.fillStyle = g;
      ctx.fillRect(px - 150, py - 150, 300, 300);
      for (let i = 0; i < 8; i++) {
        const ang = t * 0.0008 * (0.6 + sp * 0.4) + i * (TAU / 8);
        const dist = 28 + ((t * 0.02 + i * 17) % 68);
        ctx.fillStyle = rgba(a, (1 - dist / 100) * 0.55);
        ctx.beginPath();
        ctx.arc(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, 1.6, 0, TAU);
        ctx.fill();
      }
    } else if (cursorMode === 'prism-shift') {
      const cols = [a, soft, mixRgb(a, { r: 130, g: 210, b: 255 }, 0.55)];
      for (let i = 0; i < 3; i++) {
        const off = 18 + i * 14;
        const ang = t * 0.0005 + i * (TAU / 3);
        const gx = px + Math.cos(ang) * off;
        const gy = py + Math.sin(ang) * off;
        const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 96);
        g.addColorStop(0, rgba(cols[i], 0.14));
        g.addColorStop(1, rgba(cols[i], 0));
        ctx.fillStyle = g;
        ctx.fillRect(gx - 96, gy - 96, 192, 192);
      }
    } else if (cursorMode === 'ember-wake') {
      for (let i = cursorParticles.length - 1; i >= 0; i--) {
        const p = cursorParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy -= 0.008;
        p.life -= p.decay * (0.55 + sp * 0.45);
        if (p.life <= 0) { cursorParticles.splice(i, 1); continue; }
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.2);
        g.addColorStop(0, rgba(a, p.life * 0.6));
        g.addColorStop(1, rgba(a, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4.2, 0, TAU);
        ctx.fill();
      }
      const g = ctx.createRadialGradient(px, py, 0, px, py, 70);
      g.addColorStop(0, rgba(a, 0.13));
      g.addColorStop(1, rgba(a, 0));
      ctx.fillStyle = g;
      ctx.fillRect(px - 70, py - 70, 140, 140);
    } else if (cursorMode === 'ink-repel') {
      ctx.strokeStyle = rgba(soft, 0.2);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 54, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * TAU + t * 0.0004;
        const dist = 30 + 30 * Math.abs(Math.sin(t * 0.0018 + i));
        ctx.fillStyle = rgba(i % 2 ? a : soft, 0.5);
        ctx.beginPath();
        ctx.arc(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, 1.7, 0, TAU);
        ctx.fill();
      }
    } else if (cursorMode === 'spotlight-carve') {
      const g = ctx.createRadialGradient(px, py, 16, px, py, 290);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.16)');
      g.addColorStop(1, 'rgba(0,0,0,0.58)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = rgba(a, 0.18);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 88, 0, TAU);
      ctx.stroke();
    } else if (cursorMode === 'parallax-tilt') {
      const nx = px / Math.max(1, w) - 0.5;
      const ny = py / Math.max(1, h) - 0.5;
      const gx = w * 0.5 - nx * 130;
      const gy = h * 0.5 - ny * 96;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 320);
      g.addColorStop(0, rgba(a, 0.14));
      g.addColorStop(1, rgba(a, 0));
      ctx.fillStyle = g;
      ctx.fillRect(gx - 320, gy - 320, 640, 640);
      ctx.strokeStyle = rgba(soft, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 22 + Math.abs(nx) * 16, 0, TAU);
      ctx.stroke();
    } else if (cursorMode === 'orbit-pull') {
      ctx.strokeStyle = rgba(a, 0.2);
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(px, py, 24 + i * 18, 0, TAU);
        ctx.stroke();
      }
      for (let i = 0; i < 2; i++) {
        const ang = t * 0.0012 * (i ? -1 : 1) * (0.5 + sp * 0.5) + i * Math.PI;
        ctx.fillStyle = rgba(i ? soft : a, 0.7);
        ctx.beginPath();
        ctx.arc(px + Math.cos(ang) * 42, py + Math.sin(ang) * 42, 2.4, 0, TAU);
        ctx.fill();
      }
    } else if (cursorMode === 'ripple-touch') {
      const g = ctx.createRadialGradient(px, py, 0, px, py, 72);
      g.addColorStop(0, rgba(a, 0.14));
      g.addColorStop(1, rgba(a, 0));
      ctx.fillStyle = g;
      ctx.fillRect(px - 72, py - 72, 144, 144);
      for (let i = 0; i < 3; i++) {
        const radius = 12 + ((t * 0.035 * (0.5 + sp) + i * 38) % 114);
        ctx.strokeStyle = rgba(a, Math.max(0, (1 - radius / 126) * 0.55));
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  const inits = {
    'embers': initEmbers,
    'cosmic-dust': initCosmic,
    'aurora-pulse': initAurora,
    'geometric-void': initGeom,
    'rain-streaks': initRain,
    'orbit-rings': initOrbit,
    'ash-drift': initAsh,
    'grid-pulse': initGrid,
    'nebula-bloom': initNebula,
    'tide-lines': initTide,
    'spark-rain': initSpark,
    'eclipse-glow': initEclipse
  };
  const draws = {
    'embers': drawEmbers,
    'cosmic-dust': drawCosmic,
    'aurora-pulse': drawAurora,
    'geometric-void': drawGeom,
    'rain-streaks': drawRain,
    'orbit-rings': drawOrbit,
    'ash-drift': drawAsh,
    'grid-pulse': drawGrid,
    'nebula-bloom': drawNebula,
    'tide-lines': drawTide,
    'spark-rain': drawSpark,
    'eclipse-glow': drawEclipse
  };

  function cancelLoop() {
    rafToken++;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function loop(ts, token) {
    if (!running || token !== rafToken) return;
    const draw = draws[effect];
    if (draw) draw(ts || 0);
    if (pointer.active && !reduced) drawCursor(ts || 0);
    raf = requestAnimationFrame((t) => loop(t, token));
  }

  window.CanvasEngine = {
    setEffect(name, newPalette, newParams, newCursorMode) {
      if (newPalette) palette = newPalette;
      if (newParams) {
        params = {
          density: clamp(Number(newParams.density) || 60, 10, 140),
          speed: clamp(Number(newParams.speed) || 0.75, 0.1, 3)
        };
      }
      cursorMode = CURSOR_MODES.indexOf(newCursorMode) >= 0 ? newCursorMode : 'magnetic-rift';
      resetCursorState();
      cancelLoop();
      effect = name;
      if (inits[name]) inits[name]();
      running = !reduced;
      if (running) {
        const token = rafToken;
        raf = requestAnimationFrame((t) => loop(t, token));
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    },
    setPalette(p) { palette = p; },
    setPointer(x, y) {
      const active = x > -9000 && y > -9000;
      if (active && pointer.active && cursorMode === 'ember-wake') {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        if (Math.hypot(dx, dy) > 0.6 && cursorParticles.length < 64) {
          cursorParticles.push({
            x, y,
            vx: -dx * 0.07 + rand(-0.45, 0.45),
            vy: -dy * 0.07 + rand(-0.45, 0.45),
            r: rand(1.2, 2.7),
            life: 1,
            decay: rand(0.018, 0.036)
          });
        }
      }
      pointer.x = x;
      pointer.y = y;
      pointer.active = active;
    },
    stop() {
      running = false;
      cancelLoop();
    },
    getEffectNames() { return Object.keys(draws); },
    getCursorModes() { return CURSOR_MODES.slice(); },
    resize
  };
})();
