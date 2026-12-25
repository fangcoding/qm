// Canvas background engine with 4 distinct effects.
(function () {
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');

  let raf = null;
  let rafToken = 0;
  let effect = null;
  let palette = { bg: '#0a0a0f', surface: '#13131a', accent: '#d4af37' };
  let particles = [];
  let running = false;
  let pointer = { x: -9999, y: -9999, active: false };
  let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  // ---------- embers ----------
  function initEmbers() {
    particles = [];
    const n = 90;
    for (let i = 0; i < n; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: window.innerHeight + Math.random() * 100,
        r: 1 + Math.random() * 2.5,
        vy: -(0.4 + Math.random() * 1.2),
        vx: (Math.random() - 0.5) * 0.6,
        life: Math.random(),
        flicker: Math.random() * Math.PI * 2
      });
    }
  }
  function drawEmbers(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const a = hexToRgb(palette.accent);
    for (const p of particles) {
      p.x += p.vx + Math.sin(t * 0.001 + p.flicker) * 0.3;
      p.y += p.vy;
      p.life += 0.005;
      p.flicker += 0.05;
      if (p.y < -20 || p.life > 1) {
        p.x = Math.random() * w;
        p.y = h + Math.random() * 60;
        p.life = 0;
      }
      const alpha = (1 - p.life) * 0.85;
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      grad.addColorStop(0, `rgba(${a.r},${a.g},${a.b},${alpha})`);
      grad.addColorStop(1, `rgba(${a.r},${a.g},${a.b},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- cosmic-dust ----------
  function initCosmic() {
    particles = [];
    const n = 140;
    for (let i = 0; i < n; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 0.5 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        tw: Math.random() * Math.PI * 2
      });
    }
  }
  function drawCosmic(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const a = hexToRgb(palette.accent);
    // faint connections
    ctx.strokeStyle = `rgba(${a.r},${a.g},${a.b},0.06)`;
    ctx.lineWidth = 1;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const d = Math.hypot(dx, dy);
        if (d < 120) {
          ctx.globalAlpha = (1 - d / 120) * 0.5;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.tw += 0.02;
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
      const alpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(p.tw));
      ctx.fillStyle = `rgba(${a.r},${a.g},${a.b},${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- aurora-pulse ----------
  let auroraT = 0;
  function initAurora() { auroraT = 0; }
  function drawAurora(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    auroraT += 0.004;
    const a = hexToRgb(palette.accent);
    const b = hexToRgb(palette.surface);
    for (let i = 0; i < 3; i++) {
      const yBase = h * (0.35 + i * 0.18);
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        const y = yBase + Math.sin(x * 0.003 + auroraT * (1 + i * 0.4) + i) * 60 + Math.sin(auroraT * 0.7 + i) * 30;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, yBase - 80, 0, h);
      grad.addColorStop(0, `rgba(${a.r},${a.g},${a.b},${0.18 - i * 0.04})`);
      grad.addColorStop(1, `rgba(${b.r},${b.g},${b.b},0)`);
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }

  // ---------- geometric-void ----------
  let shapes = [];
  function initGeom() {
    shapes = [];
    const n = 18;
    for (let i = 0; i < n; i++) {
      shapes.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: 20 + Math.random() * 60,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.01,
        sides: 3 + Math.floor(Math.random() * 4),
        phase: Math.random() * Math.PI * 2
      });
    }
  }
  function drawGeom(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const a = hexToRgb(palette.accent);
    for (const s of shapes) {
      s.rot += s.vrot;
      s.phase += 0.01;
      const pulse = 1 + 0.15 * Math.sin(s.phase);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.strokeStyle = `rgba(${a.r},${a.g},${a.b},0.35)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < s.sides; i++) {
        const ang = (i / s.sides) * Math.PI * 2;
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

  const inits = {
    'embers': initEmbers,
    'cosmic-dust': initCosmic,
    'aurora-pulse': initAurora,
    'geometric-void': initGeom
  };
  const draws = {
    'embers': drawEmbers,
    'cosmic-dust': drawCosmic,
    'aurora-pulse': drawAurora,
    'geometric-void': drawGeom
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
    if (pointer.active && !reduced) {
      const a = hexToRgb(palette.accent);
      const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 140);
      g.addColorStop(0, `rgba(${a.r},${a.g},${a.b},0.18)`);
      g.addColorStop(1, `rgba(${a.r},${a.g},${a.b},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(pointer.x-140, pointer.y-140, 280, 280);
    }
    raf = requestAnimationFrame((t) => loop(t, token));
  }

  window.CanvasEngine = {
    setEffect(name, newPalette) {
      if (newPalette) palette = newPalette;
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
    setPointer(x, y) { pointer.x = x; pointer.y = y; pointer.active = true; },
    stop() {
      running = false;
      cancelLoop();
    },
    resize
  };
})();
