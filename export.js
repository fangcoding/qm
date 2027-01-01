// Quote Me v9.3 shareable image-card export (PNG): 4:5 Post, 9:16 Story, 1:1 Square.
// Prefix-aware canvas renderer for the 48 identities: surface families/variants,
// band textures, frames, keyword styles, typography weights and layouts.
(function () {
  'use strict';

  const W = 1080, H = 1350, PAD = 96, FRAME_GAP = 42;

  // Export ratio table. 4:5 (1080x1350) is the default Post card; Story and
  // Square reuse every identity while scaling margins, frames, motifs and type.
  const EXPORT_RATIOS = {
    '4:5': { w: 1080, h: 1350, label: '4:5', name: 'Post', blockTop: 170, blockBottom: 1030, maxSize: 70, metaOffset: 232, footerOffset: 58 },
    '9:16': { w: 1080, h: 1920, label: '9:16', name: 'Story', blockTop: 250, blockBottom: 1510, maxSize: 84, metaOffset: 300, footerOffset: 80 },
    '1:1': { w: 1080, h: 1080, label: '1:1', name: 'Square', blockTop: 152, blockBottom: 760, maxSize: 64, metaOffset: 200, footerOffset: 56 }
  };
  const DEFAULT_EXPORT_RATIO = '4:5';
  const RATIO_ALIASES = {
    '4x5': '4:5', '4-5': '4:5', 'post': '4:5', '1080x1350': '4:5',
    'story': '9:16', '9x16': '9:16', '9-16': '9:16', '1080x1920': '9:16',
    'square': '1:1', '1x1': '1:1', '1-1': '1:1', '1080x1080': '1:1'
  };

  function normalizeExportRatio(ratio) {
    const raw = String(ratio == null ? '' : ratio).trim().toLowerCase();
    if (EXPORT_RATIOS[raw]) return raw;
    if (RATIO_ALIASES[raw]) return RATIO_ALIASES[raw];
    return DEFAULT_EXPORT_RATIO;
  }

  function ratioConfig(ratio) {
    return EXPORT_RATIOS[normalizeExportRatio(ratio)];
  }

  // Unified decorative scale derived from canvas area vs the 1080x1350 base.
  function exportScale(w, h) {
    return Math.sqrt((w * h) / (W * H));
  }

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function parseHex(hex) {
    const h = String(hex || '#000000').replace('#', '');
    let r, g, b;
    if (h.length === 3) {
      r = parseInt(h[0] + h[0], 16); g = parseInt(h[1] + h[1], 16); b = parseInt(h[2] + h[2], 16);
    } else {
      r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
    }
    if (isNaN(r) || isNaN(g) || isNaN(b)) return [0, 0, 0];
    return [r, g, b];
  }

  function rgba(hex, a) {
    const p = parseHex(hex);
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + clamp(Number(a) || 0, 0, 1) + ')';
  }

  function mixHex(a, b, t) {
    const A = parseHex(a), B = parseHex(b), k = clamp(Number(t) || 0, 0, 1);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * k) + ',' +
      Math.round(A[1] + (B[1] - A[1]) * k) + ',' +
      Math.round(A[2] + (B[2] - A[2]) * k) + ')';
  }

  function luminance(hex) {
    const p = parseHex(hex);
    return (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255;
  }

  function roleColor(role, p) {
    if (role === 'keyword' || role === 'kw') return p.keyword || p.accent || '#d4af37';
    if (role === 'accent') return p.accent || p.keyword || '#d4af37';
    if (role === 'border') return p.border || '#2a2a3d';
    if (role === 'ink') return p.ink || '#f5f1e8';
    if (role === 'bg') return p.bg || '#0a0a0f';
    if (role === 'surface') return p.surface || '#13131a';
    return role || '#d4af37';
  }

  function gradientLine(x, y, w, h, deg) {
    const rad = (Number(deg) || 0) * Math.PI / 180;
    const vx = Math.sin(rad), vy = -Math.cos(rad);
    const len = Math.abs(w * vx) + Math.abs(h * vy);
    const cx = x + w / 2, cy = y + h / 2;
    return [cx - vx * len / 2, cy - vy * len / 2, cx + vx * len / 2, cy + vy * len / 2];
  }

  function linearGradient(ctx, x, y, w, h, deg, stops) {
    const l = gradientLine(x, y, w, h, deg);
    const g = ctx.createLinearGradient(l[0], l[1], l[2], l[3]);
    for (let i = 0; i < stops.length; i++) g.addColorStop(clamp(stops[i][0], 0, 1), stops[i][1]);
    return g;
  }

  function ellipseFill(ctx, cx, cy, rx, ry, stops) {
    const R = Math.max(1, rx), rY = Math.max(1, ry);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, rY / R);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    for (let i = 0; i < stops.length; i++) g.addColorStop(clamp(stops[i][0], 0, 1), stops[i][1]);
    ctx.fillStyle = g;
    ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.restore();
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function parseSegments(text) {
    const segs = [];
    const re = /<span class="keyword">([\s\S]*?)<\/span>|([^<]+)/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m[1] !== undefined) segs.push({ t: m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), kw: true });
      else if (m[2]) segs.push({ t: m[2].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), kw: false });
    }
    return segs;
  }

  function fontFamily(theme) {
    const typo = theme.typography || {};
    if (window.FONT_MAP && typo.font && window.FONT_MAP[typo.font]) return window.FONT_MAP[typo.font];
    if (typo.fontFamily) return typo.fontFamily;
    return "'Playfair Display', serif";
  }

  function fontString(weight, style, size, family) {
    return (style || 'normal') + ' ' + (weight || 400) + ' ' + size + 'px ' + family;
  }

  // ---------- Surface ----------
  // Per-surface-mode parameters mirrored from styles.css (6 families x 8 variants).
  const SURFACE_PARAMS = {
    'gradient-veil': { angle: 128, mid: .52, blend: .74 },
    'gradient-crest': { angle: 144, mid: .60, blend: .82 },
    'gradient-shoal': { angle: 158, mid: .48, blend: .70 },
    'gradient-prism': { angle: 112, mid: .64, blend: .88 },
    'gradient-stratus': { angle: 172, mid: .56, blend: .66 },
    'gradient-gleam': { angle: 96, mid: .44, blend: .80 },
    'gradient-fold': { angle: 184, mid: .68, blend: .72 },
    'gradient-wash': { angle: 120, mid: .40, blend: .76 },
    'mesh-loom': { ax: .10, ay: .12, bx: .86, by: .84, cx: .70, cy: .08, sa: .62, sb: .56, sc: .55, sd: .50 },
    'mesh-bloom': { ax: .18, ay: .20, bx: .82, by: .78, cx: .76, cy: .14, sa: .56, sb: .60, sc: .55, sd: .50 },
    'mesh-wisp': { ax: .08, ay: .24, bx: .90, by: .70, cx: .62, cy: .06, sa: .66, sb: .48, sc: .52, sd: .46 },
    'mesh-haze': { ax: .24, ay: .10, bx: .76, by: .88, cx: .80, cy: .18, sa: .58, sb: .52, sc: .48, sd: .54 },
    'mesh-current': { ax: .14, ay: .30, bx: .84, by: .76, cx: .66, cy: .12, sa: .64, sb: .44, sc: .58, sd: .48 },
    'mesh-weave': { ax: .20, ay: .16, bx: .80, by: .86, cx: .72, cy: .22, sa: .54, sb: .58, sc: .50, sd: .52 },
    'mesh-pulse': { ax: .12, ay: .18, bx: .88, by: .80, cx: .74, cy: .10, sa: .60, sb: .50, sc: .46, sd: .56 },
    'mesh-drift': { ax: .16, ay: .26, bx: .86, by: .74, cx: .68, cy: .06, sa: .52, sb: .54, sc: .60, sd: .44 },
    'framed-relic': { angle: 180, top: .30, bottom: .70 },
    'framed-plate': { angle: 180, top: .36, bottom: .64 },
    'framed-border': { angle: 180, top: .24, bottom: .76 },
    'framed-alcove': { angle: 180, top: .40, bottom: .60 },
    'framed-mount': { angle: 180, top: .28, bottom: .66 },
    'framed-casing': { angle: 180, top: .34, bottom: .72 },
    'framed-trim': { angle: 180, top: .38, bottom: .74 },
    'framed-bezel': { angle: 180, top: .26, bottom: .68 },
    'split-seam': { angle: 116, split: .5555, accent: .50 },
    'split-bisect': { angle: 90, split: .504, accent: .44 },
    'split-schism': { angle: 128, split: .61, accent: .54 },
    'split-ridge': { angle: 104, split: .46, accent: .46 },
    'split-slash': { angle: 138, split: .58, accent: .58 },
    'split-crease': { angle: 82, split: .52, accent: .42 },
    'split-hinge': { angle: 122, split: .63, accent: .48 },
    'split-meridian': { angle: 74, split: .44, accent: .52 },
    'vignette-tunnel': { rx: .84, ry: .76, vx: .50, vy: .48 },
    'vignette-hearth': { rx: .92, ry: .82, vx: .50, vy: .54 },
    'vignette-iris': { rx: .78, ry: .74, vx: .48, vy: .46 },
    'vignette-cove': { rx: .96, ry: .72, vx: .46, vy: .52 },
    'vignette-hollow': { rx: .72, ry: .80, vx: .52, vy: .50 },
    'vignette-well': { rx: .86, ry: .88, vx: .50, vy: .44 },
    'vignette-dusk': { rx: .90, ry: .68, vx: .50, vy: .56 },
    'vignette-orbit': { rx: .80, ry: .84, vx: .54, vy: .42 },
    'flat-paper': { angle: 150, mix: .34, mid: .58 },
    'flat-matte': { angle: 180, mix: .24, mid: .46 },
    'flat-linen': { angle: 90, mix: .28, mid: .52 },
    'flat-chalk': { angle: 160, mix: .40, mid: .64 },
    'flat-plaster': { angle: 200, mix: .30, mid: .56 },
    'flat-board': { angle: 120, mix: .36, mid: .48 },
    'flat-stone': { angle: 140, mix: .22, mid: .60 },
    'flat-slate': { angle: 170, mix: .32, mid: .42 }
  };

  // 48 band textures, one entry per surfaceBand. `v` is the band vignette shape.
  const BAND_TEXTURES = {
    'void-eclipse': { k: 'glow', c: 'ink', a: .06, x: .5, y: .08, rx: .9, ry: .55, v: 'halo' },
    'indigo-web': { k: 'cross', c: 'accent', a: .06, angle: 30, gap: 46, w: 1, v: 'corners' },
    'parchment-ember': { k: 'glow', c: 'accent', a: .2, x: .5, y: 1.12, rx: .85, ry: .56, v: 'edge' },
    'slate-tide': { k: 'lines', c: 'ink', a: .03, angle: 174, gap: 18, w: 2, v: 'corners' },
    'charcoal-ticket': { k: 'lines', c: 'ink', a: .04, angle: 0, gap: 9, w: 1, v: 'rim' },
    'plum-starfield': { k: 'dots', c: 'ink', a: .22, n: 70, rmin: 1, rmax: 2.2, seed: 11, v: 'corners' },
    'sky-ripple': { k: 'rings', c: 'accent', a: .06, x: .8, y: .12, gap: 23, w: 1, v: 'edge' },
    'oxblood-fault': { k: 'slashes', c: 'accent', a: .13, cuts: [[122, 0, .46, 1, .54], [58, 0, .68, 1, .42]], v: 'rim' },
    'concrete-grid': { k: 'grid', c: 'ink', a: .04, gx: 32, gy: 32, w: 1, v: 'edge' },
    'newsprint-blocks': { k: 'blocks', c: 'ink', a: .05, spans: [[0, .18, 1], [.24, .55, .6]], v: 'edge' },
    'forest-smoke': { k: 'blobs', c: 'accent', a: .10, blobs: [[.24, .30, .6, .42], [.82, .76, .5, .38]], v: 'rim' },
    'bone-circuit': { k: 'grid', c: 'ink', a: .07, gx: 29, gy: 37, w: 1, v: 'edge' },
    'sage-topo': { k: 'rings', c: 'ink', a: .05, x: .2, y: .8, gap: 17, w: 1, v: 'corners' },
    'seaglass-roots': { k: 'lines', c: 'accent', a: .07, angle: 96, gap: 24, w: 2, v: 'rim' },
    'blush-ripples': { k: 'rings', c: 'accent', a: .05, x: .5, y: 1.1, gap: 27, w: 1, v: 'edge' },
    'ochre-halftone': { k: 'cross', c: 'ink', a: .05, angle: 45, gap: 10, w: 2, v: 'rim' },
    'indigo-skyline': { k: 'blocks', c: 'ink', a: .05, spans: [[.12, .22, 1], [.38, .58, .8], [.76, .88, .9]], v: 'edge' },
    'void-waveform': { k: 'lines', c: 'accent', a: .08, angle: 0, gap: 26, w: 1, v: 'rim' },
    'parchment-ink': { k: 'blobs', c: 'ink', a: .09, blobs: [[.18, .24, .5, .38], [.84, .78, .42, .34]], v: 'edge' },
    'oxblood-prism': { k: 'conic', c: 'accent', a: .12, x: .74, y: .24, n: 10, kind: 'wedge', spread: .46, v: 'rim' },
    'bone-fibers': { k: 'lines', c: 'ink', a: .03, angle: 84, gap: 19, w: 1, v: 'edge' },
    'plum-orbit': { k: 'rings', c: 'accent', a: .09, x: .7, y: .3, gap: 35, w: 1, v: 'rim' },
    'seaglass-compass': { k: 'conic', c: 'accent', a: .06, x: .5, y: .5, n: 8, kind: 'ray', v: 'edge' },
    'concrete-weave': { k: 'cross', c: 'ink', a: .04, angle: 45, gap: 9, w: 1, v: 'rim' },
    'charcoal-embers': { k: 'glow', c: 'accent', a: .2, x: .5, y: 1.08, rx: .68, ry: .68, v: 'rim' },
    'void-orbit': { k: 'rings', c: 'ink', a: .05, x: .5, y: .5, gap: 49, w: 1, v: 'edge' },
    'slate-arcs': { k: 'rings', c: 'ink', a: .04, x: .82, y: .1, gap: 22, w: 2, v: 'rim' },
    'concrete-hatch': { k: 'lines', c: 'ink', a: .03, angle: -45, gap: 7, w: 1, v: 'edge' },
    'plum-bokeh': { k: 'bokeh', c: 'accent', a: .12, n: 14, rmin: 14, rmax: 46, seed: 29, v: 'rim' },
    'ochre-ledger': { k: 'ledger', c: 'ink', a: .07, gap: 28, x: 53, v: 'edge' },
    'newsprint-matrix': { k: 'grid', c: 'ink', a: .05, gx: 8, gy: 12, w: 1, v: 'rim' },
    'forest-nebula': { k: 'blobs', c: 'accent', a: .15, blobs: [[.30, .34, .66, .52], [.78, .72, .5, .46]], v: 'edge' },
    'bone-geometry': { k: 'slashes', c: 'ink', a: .05, cuts: [[135, 0, .46, 1, .46], [45, 0, .62, 1, .62]], v: 'rim' },
    'oxblood-moire': { k: 'rings', c: 'accent', a: .07, x: .28, y: .36, gap: 12, w: 1, second: { x: .72, y: .64, c: 'ink', a: .04 }, v: 'edge' },
    'sky-aurora': { k: 'bands', c: 'accent', a: .11, angle: 196, bands: [[.32, .12], [.58, .10]], v: 'rim' },
    'ochre-burst': { k: 'conic', c: 'ink', a: .04, x: .5, y: .5, n: 24, kind: 'ray', v: 'edge' },
    'seaglass-rain': { k: 'lines', c: 'ink', a: .04, angle: 104, gap: 19, w: 1, v: 'rim' },
    'sage-sprout': { k: 'sprout', c: 'accent', a: .07, x1: .24, x2: .74, v: 'edge' },
    'newsprint-mesh': { k: 'cross', c: 'ink', a: .03, angle: 30, gap: 12, w: 1, v: 'rim' },
    'charcoal-sunburst': { k: 'conic', c: 'accent', a: .08, x: .5, y: 1.18, n: 36, kind: 'wedge', spread: .5, v: 'rim' },
    'slate-bars': { k: 'blocks', c: 'ink', a: .04, spans: [[.10, .14, 1], [.46, .56, .8], [.88, .94, .8]], v: 'edge' },
    'blush-shutter': { k: 'lines', c: 'accent', a: .04, angle: 0, gap: 15, w: 3, v: 'rim' },
    'sage-shafts': { k: 'bands', c: 'accent', a: .08, angle: 114, bands: [[.38, .12], [.72, .06]], v: 'edge' },
    'sky-ribbon': { k: 'bands', c: 'accent', a: .09, angle: 124, bands: [[.30, .04], [.58, .03]], v: 'rim' },
    'forest-glass': { k: 'glass', c: 'accent', a: .10, x: .5, y: .5, n: 8, v: 'rim' },
    'indigo-spark': { k: 'dots', c: 'accent', a: .22, n: 52, rmin: 1, rmax: 2.6, seed: 46, v: 'edge' },
    'parchment-pixels': { k: 'grid', c: 'ink', a: .04, gx: 11, gy: 22, w: 2, v: 'rim' },
    'blush-dust': { k: 'dots', c: 'accent', a: .08, n: 90, rmin: 1, rmax: 3.2, seed: 48, v: 'edge' }
  };

  function drawLineSet(ctx, color, alpha, angle, gap, width) {
    const W = ctx.canvas.width, H = ctx.canvas.height, S = exportScale(W, H);
    const g = Math.max(4 * S, (gap || 16) * S), span = Math.hypot(W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate((Number(angle) || 0) * Math.PI / 180);
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = Math.max(1, (width || 1) * S);
    const count = Math.min(260, Math.ceil(span / g));
    for (let i = -count; i <= count; i++) {
      const y = i * g;
      ctx.beginPath(); ctx.moveTo(-span, y); ctx.lineTo(span, y); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBandTexture(ctx, band, p) {
    const t = BAND_TEXTURES[band];
    if (!t) return;
    const W = ctx.canvas.width, H = ctx.canvas.height, S = exportScale(W, H);
    const color = roleColor(t.c, p), alpha = t.a || 0.05;
    ctx.save();
    if (t.k === 'glow') {
      ellipseFill(ctx, t.x * W, t.y * H, t.rx * W, t.ry * H, [[0, rgba(color, alpha)], [.7, rgba(color, alpha * .35)], [1, rgba(color, 0)]]);
    } else if (t.k === 'blobs') {
      for (const b of t.blobs) {
        ellipseFill(ctx, b[0] * W, b[1] * H, b[2] * W, b[3] * H, [[0, rgba(color, alpha)], [.72, rgba(color, 0)]]);
      }
    } else if (t.k === 'lines') {
      drawLineSet(ctx, color, alpha, t.angle, t.gap, t.w);
    } else if (t.k === 'cross') {
      drawLineSet(ctx, color, alpha, t.angle, t.gap, t.w);
      drawLineSet(ctx, color, alpha, -t.angle, t.gap, t.w);
    } else if (t.k === 'grid') {
      drawLineSet(ctx, color, alpha, 0, t.gy, t.w);
      drawLineSet(ctx, color, alpha, 90, t.gx, t.w);
    } else if (t.k === 'ledger') {
      drawLineSet(ctx, color, alpha, 0, t.gap, 1);
      ctx.strokeStyle = rgba(roleColor('accent', p), alpha * 1.4);
      ctx.lineWidth = Math.max(1, S);
      const lx = (t.x || 53) * S;
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, H); ctx.stroke();
    } else if (t.k === 'rings') {
      const sets = [{ x: t.x, y: t.y, gap: t.gap, w: t.w, c: color, a: alpha }, t.second || null].filter(Boolean);
      for (const s of sets) {
        const c = s === t.second ? roleColor(s.c, p) : s.c;
        const maxR = Math.hypot(W, H) * 1.1;
        const gap = Math.max(6 * S, (s.gap || 12) * S), count = Math.min(90, Math.ceil(maxR / gap));
        ctx.strokeStyle = rgba(c, s.a === t.a ? alpha : s.a);
        ctx.lineWidth = Math.max(1, (s.w || 1) * S);
        for (let i = 1; i <= count; i++) {
          ctx.beginPath(); ctx.arc(s.x * W, s.y * H, i * gap, 0, Math.PI * 2); ctx.stroke();
        }
      }
    } else if (t.k === 'dots' || t.k === 'bokeh') {
      const rnd = mulberry32(t.seed || 7);
      const n = clamp(Math.round((t.n || 40) * S * S), 1, 140);
      for (let i = 0; i < n; i++) {
        const x = rnd() * W, y = rnd() * H;
        const r = ((t.rmin || 1) + rnd() * ((t.rmax || 3) - (t.rmin || 1))) * S;
        if (t.k === 'bokeh') ellipseFill(ctx, x, y, r * 2.4, r * 2.4, [[0, rgba(color, alpha)], [.55, rgba(color, alpha * .45)], [1, rgba(color, 0)]]);
        else { ctx.fillStyle = rgba(color, alpha * (.5 + rnd() * .5)); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      }
    } else if (t.k === 'blocks') {
      for (const s of t.spans) {
        ctx.fillStyle = rgba(color, alpha * (s[2] || 1));
        const x0 = clamp(s[0], 0, 1) * W, x1 = clamp(s[1], 0, 1) * W;
        ctx.fillRect(x0, 0, Math.max(0, x1 - x0), H);
      }
    } else if (t.k === 'conic' || t.k === 'glass') {
      const cx = t.x * W, cy = t.y * H, n = clamp(t.n || 12, 3, 64);
      const step = Math.PI * 2 / n;
      if (t.k === 'glass') {
        for (let i = 0; i < n; i++) {
          ctx.fillStyle = rgba(i % 2 ? color : roleColor('ink', p), i % 2 ? alpha : alpha * .5);
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, Math.hypot(W, H), i * step, (i + 1) * step); ctx.closePath(); ctx.fill();
        }
      } else if (t.kind === 'ray') {
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = Math.max(1, 1.5 * S);
        const R = Math.hypot(W, H);
        for (let i = 0; i < n; i++) {
          const a = i * step;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
        }
      } else {
        const spread = t.spread || .5;
        for (let i = 0; i < n; i += 2) {
          ctx.fillStyle = rgba(color, alpha);
          ctx.beginPath(); ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, Math.hypot(W, H), (i / n) * Math.PI * 2, ((i / n) + spread / n) * Math.PI * 2);
          ctx.closePath(); ctx.fill();
        }
      }
    } else if (t.k === 'bands') {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate((Number(t.angle) - 90) * Math.PI / 180);
      const span = Math.hypot(W, H);
      for (const b of t.bands) {
        const y = (b[0] - .5) * span;
        ctx.fillStyle = rgba(color, alpha);
        ctx.fillRect(-span, y, span * 2, Math.max(2 * S, b[1] * span));
      }
      ctx.restore();
    } else if (t.k === 'slashes') {
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = Math.max(1, 2 * S);
      ctx.beginPath();
      for (const l of t.cuts) {
        const rad = l[0] * Math.PI / 180;
        const dx = Math.cos(rad), dy = -Math.sin(rad);
        ctx.moveTo(l[1] * W + dx * W * .1, l[2] * H + dy * H * .1);
        ctx.lineTo(l[3] * W + dx * W * .1, l[4] * H + dy * H * .1);
      }
      ctx.stroke();
    } else if (t.k === 'sprout') {
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = Math.max(1, 2 * S);
      for (let i = 0; i < 7; i++) {
        const x = (t.x1 + (t.x2 - t.x1) * (i / 6)) * W;
        ctx.beginPath(); ctx.moveTo(x, H); ctx.quadraticCurveTo(x + 28 * S * Math.sin(i), H * .55, x + (i % 2 ? 42 : -34) * S, H * .24); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBandVignette(ctx, band, p) {
    const t = BAND_TEXTURES[band];
    if (!t) return;
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const light = luminance(p.bg || '#000000') > .55;
    const dark = '#000000';
    const a = light ? 0.16 : 0.48;
    ctx.save();
    if (t.v === 'corners') {
      ellipseFill(ctx, 0, 0, W * .62, H * .58, [[0, rgba(dark, a)], [1, rgba(dark, 0)]]);
      ellipseFill(ctx, W, H, W * .62, H * .58, [[0, rgba(dark, a)], [1, rgba(dark, 0)]]);
    } else if (t.v === 'edge') {
      ctx.fillStyle = linearGradient(ctx, 0, 0, W, H, 180, [[0, rgba(dark, a)], [.2, rgba(dark, 0)], [.8, rgba(dark, 0)], [1, rgba(dark, a)]]);
      ctx.fillRect(0, 0, W, H);
    } else if (t.v === 'halo') {
      ellipseFill(ctx, W * .5, H * .46, W * .78, H * .72, [[0, rgba(dark, 0)], [.4, rgba(dark, 0)], [1, rgba(dark, a)]]);
    } else {
      ellipseFill(ctx, W * .5, H * .5, W * .86, H * .78, [[0, rgba(dark, 0)], [.46, rgba(dark, 0)], [1, rgba(dark, a)]]);
    }
    ctx.restore();
  }

  function drawSurface(ctx, theme) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const p = theme.palette || {};
    const bg = p.bg || '#0a0a0f', surface = p.surface || '#13131a';
    const accent = p.accent || '#d4af37', keyword = p.keyword || accent;
    const mode = String(theme.surfaceMode || 'flat-paper');
    const family = mode.split('-')[0];
    const sp = SURFACE_PARAMS[mode] || {};
    const band = theme.surfaceBand || '';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (family === 'gradient') {
      const blendColor = mixHex(bg, accent, 1 - (sp.blend != null ? sp.blend : .78));
      ctx.fillStyle = linearGradient(ctx, 0, 0, W, H, sp.angle != null ? sp.angle : 135, [
        [0, bg], [sp.mid != null ? sp.mid : .56, surface], [1, blendColor]
      ]);
      ctx.fillRect(0, 0, W, H);
    } else if (family === 'mesh') {
      ellipseFill(ctx, (sp.ax != null ? sp.ax : .12) * W, (sp.ay != null ? sp.ay : .14) * H,
        (sp.sa != null ? sp.sa : .6) * W, (sp.sb != null ? sp.sb : .55) * H,
        [[0, rgba(accent, .17)], [.7, rgba(accent, 0)]]);
      ellipseFill(ctx, (sp.bx != null ? sp.bx : .88) * W, (sp.by != null ? sp.by : .82) * H,
        (sp.sc != null ? sp.sc : .55) * W, (sp.sd != null ? sp.sd : .5) * H,
        [[0, rgba(keyword, .14)], [.72, rgba(keyword, 0)]]);
      ellipseFill(ctx, (sp.cx != null ? sp.cx : .74) * W, (sp.cy != null ? sp.cy : .1) * H,
        .46 * W, .44 * H, [[0, rgba(surface, .85)], [.7, rgba(surface, 0)]]);
    } else if (family === 'framed') {
      const top = sp.top != null ? sp.top : .32, bottom = sp.bottom != null ? sp.bottom : .68;
      ctx.fillStyle = linearGradient(ctx, 0, 0, W, H, sp.angle != null ? sp.angle : 180, [
        [0, rgba(surface, .6)], [top, rgba(surface, 0)], [bottom, rgba(surface, 0)], [1, rgba(surface, .42)]
      ]);
      ctx.fillRect(0, 0, W, H);
    } else if (family === 'split') {
      const s = clamp(sp.split != null ? sp.split : .5555, .08, .92);
      const a = sp.accent != null ? sp.accent : .5;
      ctx.fillStyle = linearGradient(ctx, 0, 0, W, H, sp.angle != null ? sp.angle : 116, [
        [0, rgba(accent, 0)], [s, rgba(accent, 0)], [s + .002, rgba(accent, a)],
        [s + .012, surface], [1, surface]
      ]);
      ctx.fillRect(0, 0, W, H);
    } else if (family === 'vignette') {
      ellipseFill(ctx, (sp.vx != null ? sp.vx : .5) * W, (sp.vy != null ? sp.vy : .48) * H,
        (sp.rx != null ? sp.rx : .88) * W, (sp.ry != null ? sp.ry : .78) * H,
        [[0, surface], [.72, bg], [1, bg]]);
    } else {
      ctx.fillStyle = linearGradient(ctx, 0, 0, W, H, sp.angle != null ? sp.angle : 150, [
        [0, rgba(surface, sp.mix != null ? sp.mix : .34)],
        [sp.mid != null ? sp.mid : .58, rgba(surface, 0)]
      ]);
      ctx.fillRect(0, 0, W, H);
    }

    drawBandTexture(ctx, band, p);
    drawBandVignette(ctx, band, p);
  }

  // ---------- Frame ----------
  const FRAME_SUFFIXES = {
    hairline: ['silk', 'wire', 'thread', 'ink'],
    double: ['frame', 'echo', 'pane', 'rim'],
    corner: ['ticks', 'brackets', 'edges', 'snips'],
    bracket: ['clasp', 'hold', 'grip', 'clamp'],
    'rule-top': ['crest', 'crown', 'lintel', 'brow'],
    'rule-bottom': ['plinth', 'keel', 'foot', 'base'],
    'side-bar': ['spine', 'post', 'rail', 'mast'],
    ticket: ['stub', 'pass', 'voucher', 'claim'],
    stamp: ['seal', 'mark', 'press', 'sign'],
    arch: ['gate', 'portal', 'vault', 'dome'],
    grid: ['mesh', 'lattice', 'graph', 'weave'],
    notch: ['cut', 'step', 'bevel', 'chip']
  };

  const FRAME_PARAMS = {
    hairline: [
      { inset: 1, bw: 1, color: 'border', mix: 88, radius: 6, op: 1 },
      { inset: 1.15, bw: 1, color: 'keyword', mix: 46, radius: 2, op: .9 },
      { inset: .85, bw: 1, color: 'border', mix: 72, radius: 10, op: 1 },
      { inset: 1.3, bw: 2, color: 'border', mix: 95, radius: 0, op: .85 }
    ],
    double: [
      { i1: 1, i2: 1.55, bw: 1, color: 'border', mix1: 92, mix2: 48, radius: 4, op: 1 },
      { i1: 1.05, i2: 1.9, bw: 1, color: 'keyword', mix1: 56, mix2: 28, radius: 7, op: .92 },
      { i1: .95, i2: 1.35, bw: 1.5, color: 'border', mix1: 84, mix2: 62, radius: 2, op: 1 },
      { i1: 1.15, i2: 2.2, bw: 2, color: 'accent', mix1: 48, mix2: 34, radius: 10, op: .86 }
    ],
    corner: [
      { inset: 1, arm: 26, thick: 1.5, color: 'keyword', op: .8 },
      { inset: 1.15, arm: 40, thick: 2, color: 'accent', op: .9 },
      { inset: .9, arm: 18, thick: 1, color: 'keyword', op: .7 },
      { inset: 1.25, arm: 54, thick: 2.5, color: 'accent', op: .85 }
    ],
    bracket: [
      { width: 14, block: .7, off: 1.1, bw: 2, color: 'keyword', radius: 4, op: 1 },
      { width: 18, block: .9, off: 1, bw: 2, color: 'accent', radius: 2, op: .94 },
      { width: 10, block: .5, off: 1.25, bw: 3, color: 'keyword', radius: 6, op: .9 },
      { width: 22, block: .8, off: 1.4, bw: 1.5, color: 'accent', radius: 1, op: .88 }
    ],
    'rule-top': [
      { h: 2, pos: .6, stop: .58, color: 'keyword', inline: 0, op: 1 },
      { h: 3, pos: .45, stop: .7, color: 'accent', inline: .04, op: .95 },
      { h: 1, pos: .9, stop: .46, color: 'keyword', inline: -.02, op: .88 },
      { h: 4, pos: .75, stop: .84, color: 'accent', inline: .08, op: .92, radius: 2 }
    ],
    'rule-bottom': [
      { h: 2, pos: .6, stop: .58, color: 'keyword', inline: 0, op: 1 },
      { h: 3, pos: .5, stop: .74, color: 'accent', inline: .06, op: .94 },
      { h: 1, pos: 1, stop: .42, color: 'keyword', inline: -.03, op: .86 },
      { h: 4, pos: .8, stop: .88, color: 'accent', inline: .1, op: .9, radius: 2 }
    ],
    'side-bar': [
      { w: 3, block: .2, off: 1, color: 'keyword', color2: 'accent', angle: 180, radius: 3, op: 1 },
      { w: 5, block: .05, off: 1.15, color: 'accent', color2: 'keyword', angle: 180, radius: 0, op: .9 },
      { w: 2, block: .5, off: 1.3, color: 'keyword', color2: 'keyword', angle: 0, radius: 999, op: .85 },
      { w: 7, block: .35, off: .9, color: 'accent', color2: 'accent', angle: 180, radius: 2, op: .8 }
    ],
    ticket: [
      { inset: 1, inline: 1.15, bw: 1, style: 'dashed', color: 'keyword', mix: 52, radius: 10, op: 1, hole: 10, holeX: 1.55, holeY: .5 },
      { inset: 1.1, inline: 1.05, bw: 2, style: 'dashed', color: 'keyword', mix: 46, radius: 4, op: .94, hole: 14, holeX: 1.75, holeY: .38 },
      { inset: .9, inline: 1.25, bw: 1, style: 'dotted', color: 'keyword', mix: 60, radius: 14, op: .88, hole: 8, holeX: 1.35, holeY: .62 },
      { inset: 1.2, inline: 1.4, bw: 1.5, style: 'solid', color: 'keyword', mix: 38, radius: 2, op: .85, hole: 12, holeX: 1.95, holeY: .5 }
    ],
    stamp: [
      { inset: .95, inline: 1.1, bw: 2, style: 'solid', color: 'keyword', mix: 55, radius: 5, rot: -1.1, op: .78 },
      { inset: 1.05, inline: 1.25, bw: 3, style: 'double', color: 'accent', mix: 62, radius: 2, rot: 1.4, op: .7 },
      { inset: .85, inline: 1.4, bw: 1.5, style: 'dashed', color: 'keyword', mix: 48, radius: 8, rot: -.6, op: .85 },
      { inset: 1.15, inline: 1, bw: 2.5, style: 'double', color: 'accent', mix: 40, radius: 0, rot: 2.2, op: .66 }
    ],
    arch: [
      { inset: 1.15, inline: 1.15, bottom: 1, bw: 1, color: 'border', mix: 88, archR: 200, baseR: 10, op: 1 },
      { inset: 1.1, inline: 1.25, bottom: 1.05, bw: 1, color: 'keyword', mix: 42, archR: 240, baseR: 4, op: .9 },
      { inset: 1.2, inline: 1.05, bottom: .95, bw: 2, color: 'border', mix: 95, archR: 300, baseR: 0, op: .95 },
      { inset: .95, inline: 1.35, bottom: 1.1, bw: 1, color: 'accent', mix: 36, archR: 160, baseR: 20, op: .85 }
    ],
    grid: [
      { inset: 1.15, inline: 1.2, bw: 1, color: 'border', mix: 60, radius: 0, line: 'ink', lineOp: 5, lineW: 1, cell: 28, op: 1 },
      { inset: 1.25, inline: 1.25, bw: 1, color: 'keyword', mix: 34, radius: 0, line: 'accent', lineOp: 4, lineW: 1, cell: 36, op: .92 },
      { inset: 1.05, inline: 1.1, bw: 2, color: 'border', mix: 72, radius: 0, line: 'ink', lineOp: 7, lineW: 1, cell: 20, op: .96 },
      { inset: 1.3, inline: 1.35, bw: 1, color: 'accent', mix: 30, radius: 0, line: 'keyword', lineOp: 4, lineW: 2, cell: 44, op: .9 }
    ],
    notch: [
      { inset: 1, inline: 1.1, bw: 1.5, style: 'solid', color: 'border', mix: 88, cut: 18, op: 1 },
      { inset: 1.15, inline: 1.2, bw: 2, style: 'double', color: 'keyword', mix: 44, cut: 10, op: .9 },
      { inset: .9, inline: 1, bw: 1, style: 'solid', color: 'accent', mix: 38, cut: 28, op: .8 },
      { inset: 1.3, inline: 1.35, bw: 2.5, style: 'solid', color: 'border', mix: 95, cut: 6, op: .95 }
    ]
  };

  function frameFamily(frame) {
    for (const k of ['rule-top', 'rule-bottom', 'side-bar']) if (frame.indexOf(k + '-') === 0) return k;
    return String(frame).split('-')[0];
  }

  function frameConfig(frame) {
    const family = frameFamily(frame);
    const suffix = String(frame).slice(family.length + 1);
    const list = FRAME_SUFFIXES[family] || [];
    const arr = FRAME_PARAMS[family];
    if (!arr) return { family: family, cfg: {} };
    const idx = list.indexOf(suffix);
    return { family: family, cfg: arr[idx >= 0 ? idx : 0] };
  }

  function applyDash(ctx, style, lw) {
    if (style === 'dashed') ctx.setLineDash([Math.max(4, lw * 3), Math.max(3, lw * 2.2)]);
    else if (style === 'dotted') { ctx.setLineDash([Math.max(1, lw * .7), Math.max(3, lw * 2)]); ctx.lineCap = 'round'; }
    else ctx.setLineDash([]);
  }

  function strokeStyledRoundRect(ctx, x, y, w, h, r, bw, style, color, alpha) {
    ctx.save();
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = bw;
    roundRect(ctx, x, y, w, h, r);
    if (style === 'double') {
      ctx.lineWidth = Math.max(1, bw * .55);
      ctx.stroke();
      roundRect(ctx, x + bw * 1.6, y + bw * 1.6, w - bw * 3.2, h - bw * 3.2, Math.max(0, r - bw));
      ctx.stroke();
    } else {
      applyDash(ctx, style, bw);
      ctx.stroke();
    }
    ctx.restore();
  }

  function frameColor(role, p, mixPct) {
    const base = role === 'keyword' ? (p.keyword || p.accent || '#d4af37')
      : role === 'accent' ? (p.accent || p.keyword || '#d4af37')
      : (p.border || '#2a2a3d');
    if (mixPct == null) return base;
    const ink = p.ink || '#f5f1e8';
    return mixHex(base, ink, clamp((mixPct - 50) / 100, 0, .55));
  }

  function drawFrame(ctx, theme) {
    const p = theme.palette || {};
    const border = p.border || '#2a2a3d', keyword = p.keyword || '#d4af37';
    const accent = p.accent || keyword, ink = p.ink || '#f5f1e8';
    const frame = String(theme.frame || '');
    const mode = String(theme.surfaceMode || '');
    const W = ctx.canvas.width, H = ctx.canvas.height, S = exportScale(W, H);
    const g = 38 * S;
    const { family, cfg } = frameConfig(frame);
    ctx.save();
    if (mode.indexOf('framed-') === 0) {
      ctx.strokeStyle = rgba(border, 0.85); ctx.lineWidth = Math.max(1, 1.5 * S);
      ctx.strokeRect(24 * S, 24 * S, W - 48 * S, H - 48 * S);
    }
    if (!cfg || !Object.keys(cfg).length) {
      // legacy / unknown frame: thin border only
      if (frame) { ctx.strokeStyle = rgba(border, 0.9); ctx.lineWidth = Math.max(1, 1.5 * S); ctx.strokeRect(g, g, W - g * 2, H - g * 2); }
      ctx.restore();
      return;
    }
    const op = cfg.op != null ? cfg.op : 1;
    if (family === 'hairline') {
      const m = g * cfg.inset;
      const col = frameColor(cfg.color, p, cfg.mix);
      roundRect(ctx, m, m, W - m * 2, H - m * 2, (cfg.radius || 0) * S);
      ctx.strokeStyle = rgba(col, op); ctx.lineWidth = Math.max(1, cfg.bw * 1.4 * S); ctx.stroke();
    } else if (family === 'double') {
      const m1 = g * cfg.i1, m2 = g * cfg.i2, bw = Math.max(1, cfg.bw * 1.4 * S);
      const c1 = frameColor(cfg.color, p, cfg.mix1), c2 = frameColor(cfg.color, p, cfg.mix2);
      roundRect(ctx, m1, m1, W - m1 * 2, H - m1 * 2, (cfg.radius || 0) * S);
      ctx.strokeStyle = rgba(c1, op); ctx.lineWidth = bw; ctx.stroke();
      roundRect(ctx, m2, m2, W - m2 * 2, H - m2 * 2, Math.max(0, ((cfg.radius || 0) + 4) * S));
      ctx.strokeStyle = rgba(c2, op * .8); ctx.lineWidth = Math.max(1, bw * .65); ctx.stroke();
    } else if (family === 'corner') {
      const inset = g * cfg.inset, arm = cfg.arm * S, len = Math.max(24 * S, arm * 1.6);
      const x0 = inset, y0 = inset, x1 = W - inset, y1 = H - inset;
      ctx.strokeStyle = rgba(frameColor(cfg.color, p), op); ctx.lineWidth = Math.max(1.5 * S, cfg.thick * 1.4 * S);
      const corners = [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]];
      for (const c of corners) {
        ctx.beginPath(); ctx.moveTo(c[0] + c[2] * len, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * len); ctx.stroke();
      }
    } else if (family === 'bracket') {
      const off = g * cfg.off, w = cfg.width * S, bh = H * cfg.block;
      const xL = off, xR = W - off, y0 = (H - bh) / 2, y1 = (H + bh) / 2;
      ctx.strokeStyle = rgba(frameColor(cfg.color, p), op); ctx.lineWidth = Math.max(1.5 * S, cfg.bw * 1.4 * S);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(xL + w, y0); ctx.lineTo(xL, y0); ctx.lineTo(xL, y1); ctx.lineTo(xL + w, y1);
      ctx.moveTo(xR - w, y0); ctx.lineTo(xR, y0); ctx.lineTo(xR, y1); ctx.lineTo(xR - w, y1);
      ctx.stroke();
    } else if (family === 'rule-top' || family === 'rule-bottom') {
      const top = family === 'rule-top';
      const m = g * (cfg.pos || 1);
      const y = top ? m : H - m;
      const insetX = PAD * S + (cfg.inline || 0) * W;
      const col = frameColor(cfg.color, p);
      const x0 = Math.max(24 * S, insetX), x1 = Math.min(W - 24 * S, W - insetX);
      const grd = ctx.createLinearGradient(x0, y, x1, y);
      grd.addColorStop(0, rgba(col, op));
      grd.addColorStop(clamp(cfg.stop != null ? cfg.stop : .6, 0.05, .95), rgba(col, op * .45));
      grd.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = grd;
      ctx.fillRect(x0, y - cfg.h * S / 2, Math.max(0, x1 - x0), Math.max(1, cfg.h * S));
    } else if (family === 'side-bar') {
      const off = g * cfg.off, w = cfg.w * S, bh = H * cfg.block;
      const y0 = cfg.block >= 1 ? PAD * S : (H - bh) / 2;
      const c1 = frameColor(cfg.color, p), c2 = frameColor(cfg.color2 || cfg.color, p);
      const grd = ctx.createLinearGradient(0, y0, 0, y0 + bh);
      grd.addColorStop(0, rgba(c1, op)); grd.addColorStop(1, rgba(c2, op * .6));
      ctx.fillStyle = grd;
      if (cfg.radius >= 999) { roundRect(ctx, off, y0, w, bh, w / 2); ctx.fill(); }
      else ctx.fillRect(off, y0, w, bh);
    } else if (family === 'ticket') {
      const x = g * cfg.inset, y = g * cfg.inline;
      const col = frameColor(cfg.color, p, cfg.mix);
      roundRect(ctx, x, y, W - x * 2, H - y * 2, (cfg.radius || 0) * S);
      ctx.strokeStyle = rgba(col, op);
      ctx.lineWidth = Math.max(1.2 * S, cfg.bw * 1.3 * S);
      applyDash(ctx, cfg.style, ctx.lineWidth);
      ctx.stroke();
      ctx.setLineDash([]); ctx.lineCap = 'butt';
      // punched notch on the left edge
      const hy = H * (cfg.holeY != null ? cfg.holeY : .5), hr = (cfg.hole || 10) * S;
      ctx.fillStyle = p.bg || '#000';
      ctx.beginPath(); ctx.arc(x, hy, hr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba(col, op * .9); ctx.lineWidth = Math.max(1, cfg.bw * S);
      ctx.beginPath(); ctx.arc(x, hy, hr, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      // stub tear line
      ctx.setLineDash([8 * S, 8 * S]);
      ctx.strokeStyle = rgba(col, op * .4); ctx.lineWidth = Math.max(1, S);
      ctx.beginPath(); ctx.moveTo(x + hr * 1.5, hy); ctx.lineTo(W - x - hr * 0.4, hy); ctx.stroke();
      ctx.setLineDash([]);
    } else if (family === 'stamp') {
      const x = g * cfg.inset, y = g * cfg.inline;
      const col = frameColor(cfg.color, p, cfg.mix);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate((cfg.rot || 0) * Math.PI / 180);
      const hw = W / 2 - x, hh = H / 2 - y;
      ctx.strokeStyle = rgba(col, op);
      ctx.lineWidth = Math.max(1.5 * S, cfg.bw * 1.3 * S);
      if (cfg.style === 'double') {
        roundRect(ctx, -hw, -hh, hw * 2, hh * 2, (cfg.radius || 0) * S); ctx.stroke();
        ctx.lineWidth = Math.max(1, cfg.bw * .7 * S);
        const ins = 10 * S;
        roundRect(ctx, -hw + ins, -hh + ins, hw * 2 - ins * 2, hh * 2 - ins * 2, Math.max(0, ((cfg.radius || 0) - 2) * S)); ctx.stroke();
      } else {
        roundRect(ctx, -hw, -hh, hw * 2, hh * 2, (cfg.radius || 0) * S);
        applyDash(ctx, cfg.style, ctx.lineWidth);
        ctx.stroke();
      }
      ctx.restore();
    } else if (family === 'arch') {
      const col = frameColor(cfg.color, p, cfg.mix);
      const x0 = g * cfg.inline, x1 = W - g * cfg.inline;
      const yTop = g * cfg.inset, yBot = H - g * cfg.bottom;
      const r = Math.min((cfg.archR || 200) * S, (x1 - x0) / 2);
      const baseR = Math.max(0, (cfg.baseR || 0) * S);
      ctx.strokeStyle = rgba(col, op); ctx.lineWidth = Math.max(1.2 * S, cfg.bw * 1.4 * S);
      ctx.beginPath();
      ctx.moveTo(x0, yBot);
      ctx.lineTo(x0, yTop + r);
      ctx.arcTo(x0, yTop, x0 + r, yTop, r);
      ctx.lineTo(x1 - r, yTop);
      ctx.arcTo(x1, yTop, x1, yTop + r, r);
      ctx.lineTo(x1, yBot);
      if (baseR > 0) { ctx.quadraticCurveTo(x1, yBot, x1 - baseR, yBot); ctx.lineTo(x0 + baseR, yBot); ctx.quadraticCurveTo(x0, yBot, x0, yBot); }
      ctx.closePath(); ctx.stroke();
      // inner arch shadow line
      ctx.strokeStyle = rgba(col, op * .28); ctx.lineWidth = Math.max(1, S);
      const d = 10 * S;
      ctx.beginPath();
      ctx.moveTo(x0 + d, yBot - d * .5);
      ctx.lineTo(x0 + d, yTop + r);
      ctx.arcTo(x0 + d, yTop + d, x0 + r, yTop + d, Math.max(8 * S, r - d * .6));
      ctx.lineTo(x1 - r, yTop + d);
      ctx.arcTo(x1 - d, yTop + d, x1 - d, yTop + r, Math.max(8 * S, r - d * .6));
      ctx.lineTo(x1 - d, yBot - d * .5);
      ctx.stroke();
    } else if (family === 'grid') {
      const x = g * cfg.inline, y = g * cfg.inset;
      const cell = (cfg.cell || 32) * S, col = frameColor(cfg.color, p, cfg.mix);
      const lineCol = cfg.line === 'keyword' ? keyword : cfg.line === 'accent' ? accent : ink;
      ctx.strokeStyle = rgba(lineCol, (cfg.lineOp || 5) / 100); ctx.lineWidth = Math.max(1, (cfg.lineW || 1) * S);
      for (let gx = x + cell; gx < W - x; gx += cell) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, H - y); ctx.stroke(); }
      for (let gy = y + cell; gy < H - y; gy += cell) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(W - x, gy); ctx.stroke(); }
      ctx.strokeStyle = rgba(col, op); ctx.lineWidth = Math.max(1.2 * S, cfg.bw * 1.4 * S);
      ctx.strokeRect(x, y, W - x * 2, H - y * 2);
    } else if (family === 'notch') {
      const x = g * cfg.inline, y = g * cfg.inset, cut = Math.min((cfg.cut || 16) * S, Math.min(x, y) * .6);
      const col = frameColor(cfg.color, p, cfg.mix);
      function notchPath(insetPx) {
        const ix = x + insetPx, iy = y + insetPx;
        const ic = Math.max(3 * S, cut - insetPx * .4);
        ctx.beginPath();
        ctx.moveTo(ix + ic, iy); ctx.lineTo(W - ix - ic, iy); ctx.lineTo(W - ix, iy + ic);
        ctx.lineTo(W - ix, H - iy - ic); ctx.lineTo(W - ix - ic, H - iy); ctx.lineTo(ix + ic, H - iy);
        ctx.lineTo(ix, H - iy - ic); ctx.lineTo(ix, iy + ic); ctx.closePath();
      }
      ctx.strokeStyle = rgba(col, op); ctx.lineWidth = Math.max(1.2 * S, cfg.bw * 1.4 * S);
      if (cfg.style === 'double') {
        notchPath(0); ctx.stroke();
        ctx.lineWidth = Math.max(1, cfg.bw * .8 * S);
        notchPath(9 * S); ctx.stroke();
      } else {
        notchPath(0);
        applyDash(ctx, cfg.style, ctx.lineWidth);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---------- Word building ----------
  function buildWords(segs, kwStyle) {
    const words = [];
    for (const seg of segs) {
      const parts = seg.t.split(/(\s+)/);
      for (const pt of parts) {
        if (!pt.trim()) continue;
        let text = pt;
        if (seg.kw && kwStyle === 'caps') text = text.toUpperCase();
        words.push({ text, kw: seg.kw });
      }
    }
    return words;
  }

  function fontsFor(theme, size) {
    const typo = theme.typography || {};
    const family = fontFamily(theme);
    const weight = typo.weight || 400;
    const style = typo.style || 'normal';
    const kwStyle = typo.keywordStyle || 'underline';
    const base = fontString(weight, style, size, family);
    const kwWeight = Number(typo.keywordWeight) || (weight >= 700 ? weight : 700);
    const capsWeight = Number(typo.capsWeight) || kwWeight;
    const kwItalic = style === 'italic' || kwStyle === 'italic-note';
    const isCaps = kwStyle === 'caps';
    const kwSize = isCaps ? Math.round(size * 0.84) : size;
    const kwFontWeight = isCaps ? capsWeight : kwWeight;
    const kw = fontString(kwFontWeight, kwItalic ? 'italic' : style, kwSize, family);
    return { family, weight, style, base, kw, kwSize, kwStyle, isCaps };
  }

  function wrapLines(ctx, words, f, maxW) {
    ctx.font = f.base;
    const spaceW = ctx.measureText(' ').width || f.kwSize * 0.28;
    const lines = [];
    let line = { words: [], width: 0 };
    for (const w of words) {
      ctx.font = w.kw ? f.kw : f.base;
      const ww = ctx.measureText(w.text).width;
      const add = line.words.length ? spaceW + ww : ww;
      if (line.width + add > maxW && line.words.length) {
        lines.push(line);
        line = { words: [], width: 0 };
        line.words.push({ text: w.text, kw: w.kw, width: ww });
        line.width = ww;
      } else {
        line.words.push({ text: w.text, kw: w.kw, width: ww });
        line.width += add;
      }
    }
    if (line.words.length) lines.push(line);
    return { lines, spaceW };
  }

  function fitQuote(ctx, theme, words, maxW, maxH, maxSize) {
    const lh = Math.min(1.7, Math.max(1.08, Number(theme.typography && theme.typography.lineHeight) || 1.3));
    const startSize = Math.max(20, Math.round(Number(maxSize) || 70));
    let smallest = null;
    for (let size = startSize; size >= 20; size -= 2) {
      const f = fontsFor(theme, size);
      const { lines, spaceW } = wrapLines(ctx, words, f, maxW);
      let widest = 0;
      for (const line of lines) if (line.width > widest) widest = line.width;
      const lineH = size * lh;
      const blockH = lines.length * lineH;
      const candidate = { size, f, lines, spaceW, lineH, blockH, widest };
      smallest = candidate;
      if (blockH <= maxH && widest <= maxW) return candidate;
    }
    // Emergency floor: proportionally shrink the smallest candidate so neither
    // an unbreakable word nor an unusually tall stack can escape its box.
    if (smallest) {
      const k = Math.min(1, maxH / Math.max(1, smallest.blockH), maxW / Math.max(1, smallest.widest));
      if (k < 0.999) {
        const size = Math.max(10, Math.floor(smallest.size * k));
        if (size < smallest.size) {
          const f = fontsFor(theme, size);
          const { lines, spaceW } = wrapLines(ctx, words, f, maxW);
          let widest = 0;
          for (const line of lines) if (line.width > widest) widest = line.width;
          const lineH = size * lh;
          return { size, f, lines, spaceW, lineH, blockH: lines.length * lineH, widest };
        }
      }
    }
    return smallest;
  }

  // Per-style keyword parameters mirrored from styles.css. Colors are role names.
  const KW_PARAMS = {
    'underline-rule': { color: 'keyword', thick: .075, off: .18, style: 'solid' },
    'underline-blush': { color: 'accent', thick: .11, off: .22, style: 'solid' },
    'underline-exit': { color: 'keyword', thick: .09, off: .16, style: 'dashed' },
    'underline-field': { color: 'accent', thick: .10, off: .20, style: 'double' },
    'underline-joint': { color: 'keyword', thick: .16, off: .12, style: 'solid' },
    'strike-line': { color: 'keyword', thick: .075, style: 'solid' },
    'strike-stern': { color: 'accent', thick: .12, style: 'double' },
    'strike-correction': { color: 'accent', thick: .08, style: 'wavy' },
    'strike-ornament': { color: 'keyword', thick: .13, style: 'dotted' },
    'box-seal': { color: 'keyword', bw: 1.5, radius: .28, py: .02, px: .30, bg: 0, style: 'solid', extra: 'outer' },
    'box-calendar': { color: 'accent', bw: 1, radius: .12, py: .06, px: .42, bg: 6, style: 'solid', extra: 'bar' },
    'box-certain': { color: 'keyword', bw: 2, radius: .42, py: .08, px: .50, bg: 0, style: 'solid', extra: 'drop' },
    'box-slot': { color: 'keyword', bw: 1.5, radius: .08, py: .04, px: .36, bg: 0, style: 'dashed', extra: 'inset' },
    'ghost-outline': { color: 'keyword', w: 1.2, op: 1 },
    'ghost-fade': { color: 'accent', w: 1.5, op: .72 },
    'ghost-rank': { color: 'keyword', w: 2, op: .9 },
    'ghost-shutter': { color: 'accent', w: 1, op: .85 },
    'highlight-band': { color: 'keyword', angle: 180, h1: .54, h2: .94, op: .36, pad: .14 },
    'highlight-sweep': { color: 'accent', angle: 100, h1: .42, h2: 1, op: .30, pad: .18 },
    'highlight-stage': { color: 'keyword', angle: 90, h1: .20, h2: .92, op: .28, pad: .20 },
    'highlight-claim': { color: 'accent', angle: 170, h1: .60, h2: .88, op: .42, pad: .10 },
    'inset-glow': { color: 'keyword', bg: 9, radius: .30, px: .30, py: .02, bar: 20, barH: .30 },
    'inset-weave': { color: 'accent', bg: 12, radius: .20, px: .36, py: .02, bar: 0, barH: 0 },
    'inset-lien': { color: 'keyword', bg: 11, radius: .08, px: .40, py: .06, bar: 34, barH: 0, side: true },
    'marker-tally': { color: 'keyword', angle: 100, stop: .94, mix: 86, px: .26, radius: .12 },
    'marker-wash': { color: 'keyword', angle: 180, stop: 1, mix: 70, px: .32, radius: .20 },
    'marker-shift': { color: 'accent', angle: 82, stop: .88, mix: 92, px: .22, radius: .06 },
    'marker-beam': { color: 'accent', angle: 115, stop: .96, mix: 60, px: .36, radius: .30 },
    'offset-bill': { x: .075, y: .075, c1: 'accent', c2: 'keyword' },
    'offset-shard': { x: .12, y: .04, c1: 'keyword', c2: 'accent' },
    'offset-rail': { x: .14, y: 0, c1: 'accent', c2: 'keyword' },
    'offset-mail': { x: .05, y: .12, c1: 'keyword', c2: 'accent' },
    'bracket-limits': { w: .11, h: .82, color: 'keyword', m: .16, radius: 0 },
    'bracket-morning': { w: .08, h: .90, color: 'accent', m: .20, radius: 999 },
    'double-legend': { color: 'keyword', thick: .12, off: .16 },
    'double-compass': { color: 'accent', thick: .15, off: .20 },
    'double-loop': { color: 'keyword', thick: .09, off: .24 },
    'pill-ember': { color: 'keyword', bg: 14, bw: 1, bs: 58, radius: 999, py: .04, px: .55 },
    'pill-island': { color: 'accent', bg: 18, bw: 1, bs: 46, radius: 999, py: .08, px: .70 },
    'pill-ribbon': { color: 'keyword', bg: 10, bw: 2, bs: 72, radius: .28, py: .02, px: .45 },
    'pill-spark': { color: 'accent', bg: 22, bw: 1, bs: 64, radius: 999, py: .06, px: .62 }
  };

  function kwRole(role, p) {
    if (role === 'accent') return p.accent || p.keyword || '#d4af37';
    if (role === 'keyword') return p.keyword || p.accent || '#d4af37';
    return p.ink || '#f5f1e8';
  }

  function kwFamily(style) {
    if (KW_PARAMS[style]) return String(style).split('-')[0];
    const specials = ['dotted-water', 'italic-whisper', 'italic-note', 'gradient', 'split', 'cut-duotone', 'caps'];
    if (specials.indexOf(style) >= 0) return style;
    for (const fam of ['underline', 'strike', 'box', 'ghost', 'highlight', 'inset', 'marker', 'offset', 'bracket', 'double', 'pill']) {
      if (String(style).indexOf(fam) === 0) return fam;
    }
    return '';
  }

  function strokeDecorLine(ctx, x, y, w, mode, color, thick) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, thick);
    ctx.setLineDash([]);
    ctx.lineCap = 'butt';
    if (mode === 'double') {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y + thick * 1.1); ctx.lineTo(x + w, y + thick * 1.1); ctx.stroke();
    } else if (mode === 'dashed') {
      ctx.setLineDash([thick * 2.6, thick * 1.9]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
    } else if (mode === 'dotted') {
      ctx.setLineDash([Math.max(1, thick * .55), thick * 1.5]);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
    } else if (mode === 'wavy') {
      const amp = thick * .9, step = Math.max(4, thick * 2.4), n = Math.max(2, Math.ceil(w / step));
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const px = x + (w * i) / n;
        const py = y + Math.sin(i * Math.PI) * amp * (i % 2 === 0 ? 0 : 1) + (i % 2 ? amp : 0);
        if (i === 0) ctx.moveTo(px, y); else ctx.quadraticCurveTo(px - (w / n) / 2, py, px, y);
      }
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
    }
    ctx.restore();
  }

  function drawKeyword(ctx, token, x, baseline, f, p, isRtl) {
    const style = f.kwStyle;
    const kw = p.keyword || '#d4af37', accent = p.accent || kw, bg = p.bg || '#000', ink = p.ink || '#f5f1e8';
    const w = token.width, h = f.kwSize;
    const fam = kwFamily(style);
    const cfg = KW_PARAMS[style] || null;
    const c = cfg ? kwRole(cfg.color, p) : kw;
    ctx.save();
    ctx.font = f.kw;
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    const drawX = isRtl ? x + w : x;

    // --- backgrounds / frames behind the word ---
    if (fam === 'highlight' && cfg) {
      const pad = h * cfg.pad;
      const bx0 = x - pad, bx1 = x + w + pad, by0 = baseline - h * .86, by1 = baseline + h * .18;
      const g = linearGradient(ctx, bx0, by0, bx1, by1, cfg.angle, [
        [0, rgba(c, 0)], [cfg.h1, rgba(c, 0)], [cfg.h1 + .004, rgba(c, cfg.op)],
        [cfg.h2, rgba(c, cfg.op)], [Math.min(1, cfg.h2 + .004), rgba(c, 0)], [1, rgba(c, 0)]
      ]);
      ctx.fillStyle = g; ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    } else if (fam === 'inset' && cfg) {
      const px = h * cfg.px, py = h * cfg.py;
      const rx = x - px, ry = baseline - h * .88 - py, rw = w + px * 2, rh = h * 1.12 + py * 2;
      ctx.fillStyle = rgba(c, cfg.bg / 100);
      roundRect(ctx, rx, ry, rw, rh, h * cfg.radius); ctx.fill();
      ctx.strokeStyle = rgba(c, style === 'inset-lien' ? .62 : .55); ctx.lineWidth = Math.max(1.2, h * .03);
      roundRect(ctx, rx, ry, rw, rh, h * cfg.radius); ctx.stroke();
      if (cfg.side) { ctx.fillStyle = rgba(c, cfg.bar / 100); ctx.fillRect(rx, ry, h * .1, rh); }
      else if (cfg.bar) { ctx.fillStyle = rgba(c, cfg.bar / 100); ctx.fillRect(rx, baseline + h * .12, rw, h * cfg.barH); }
    } else if (fam === 'box' && cfg) {
      const bw = cfg.bw * 1.4, px = h * cfg.px, py = h * cfg.py;
      const rx = x - px, ry = baseline - h * .9 - py, rw = w + px * 2, rh = h * 1.14 + py * 2;
      const rr = h * cfg.radius;
      if (cfg.bg) { ctx.fillStyle = rgba(c, cfg.bg / 100); roundRect(ctx, rx, ry, rw, rh, rr); ctx.fill(); }
      if (cfg.extra === 'bar') { ctx.fillStyle = rgba(c, .18); ctx.fillRect(rx, baseline + h * .1, rw, h * .22); }
      if (cfg.extra === 'outer') { ctx.strokeStyle = rgba(c, .22); ctx.lineWidth = 1.2; roundRect(ctx, rx - 2, ry - 2, rw + 4, rh + 4, rr + 2); ctx.stroke(); }
      if (cfg.extra === 'drop') { ctx.fillStyle = rgba(c, .30); roundRect(ctx, rx + 3, ry + h * .1, rw, rh, rr); ctx.fill(); }
      if (cfg.extra === 'inset') { ctx.fillStyle = rgba(c, .16); ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 4); }
      ctx.strokeStyle = c; ctx.lineWidth = Math.max(1.2, bw);
      roundRect(ctx, rx, ry, rw, rh, rr);
      applyDash(ctx, cfg.style, ctx.lineWidth);
      ctx.stroke();
      ctx.setLineDash([]); ctx.lineCap = 'butt';
    } else if (fam === 'pill' && cfg) {
      const px = h * cfg.px, py = h * cfg.py;
      const rx = x - px, ry = baseline - h * .86 - py, rw = w + px * 2, rh = h * 1.04 + py * 2;
      const rr = cfg.radius >= 100 ? rh / 2 : h * cfg.radius;
      ctx.fillStyle = rgba(c, cfg.bg / 100);
      roundRect(ctx, rx, ry, rw, rh, rr); ctx.fill();
      ctx.strokeStyle = rgba(c, cfg.bs / 100); ctx.lineWidth = Math.max(1.2, cfg.bw * 1.3);
      roundRect(ctx, rx, ry, rw, rh, rr); ctx.stroke();
    } else if (fam === 'marker' && cfg) {
      const px = h * cfg.px, rx = x - px, rw = w + px * 2;
      const ry = baseline - h * .88, rh = h * 1.16;
      const col = kwRole(cfg.color, p);
      const end = mixHex(col, bg, cfg.mix / 100);
      const g = linearGradient(ctx, rx, baseline - h * .88, rx + rw, baseline + h * .28, cfg.angle, [
        [0, col], [Math.max(0, cfg.stop - .08), end], [cfg.stop, rgba(end, .92)], [1, rgba(bg, 0)]
      ]);
      ctx.fillStyle = g;
      roundRect(ctx, rx, ry, rw, rh, h * cfg.radius); ctx.fill();
    }

    // --- text fill ---
    const ghost = fam === 'ghost';
    const marker = fam === 'marker';
    const clipped = style === 'gradient' || style === 'split' || style === 'cut-duotone';
    ctx.save();
    if (ghost && cfg) {
      ctx.strokeStyle = rgba(c, cfg.op);
      ctx.lineWidth = Math.max(1.2, cfg.w * 1.5);
      ctx.lineJoin = 'round';
      ctx.strokeText(token.text, drawX, baseline);
    } else if (fam === 'offset' && cfg) {
      const ox = h * cfg.x, oy = h * cfg.y;
      ctx.fillStyle = rgba(kwRole(cfg.c1, p), .72);
      ctx.fillText(token.text, drawX + ox, baseline + oy);
      ctx.fillStyle = rgba(kwRole(cfg.c2, p), .24);
      ctx.fillText(token.text, drawX + ox * 2, baseline + oy * 2);
      ctx.fillStyle = kw;
      ctx.fillText(token.text, drawX, baseline);
    } else if (clipped) {
      const ang = style === 'gradient' ? 115 : style === 'split' ? 90 : 112;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      if (style === 'split') { g.addColorStop(0, kw); g.addColorStop(.5, kw); g.addColorStop(.5, accent); g.addColorStop(1, accent); }
      else if (style === 'cut-duotone') { g.addColorStop(0, kw); g.addColorStop(.46, kw); g.addColorStop(.46, accent); g.addColorStop(1, accent); }
      else { g.addColorStop(0, kw); g.addColorStop(.52, accent); g.addColorStop(1, kw); }
      ctx.fillStyle = g;
      ctx.fillText(token.text, drawX, baseline);
    } else if (style === 'italic-note') {
      ctx.fillStyle = rgba(accent, .22);
      ctx.fillText(token.text, drawX + h * .04, baseline + h * .04);
      ctx.fillStyle = kw;
      ctx.fillText(token.text, drawX, baseline);
    } else if (style === 'italic-whisper') {
      ctx.globalAlpha = .94;
      ctx.fillStyle = mixHex(kw, ink, .16);
      ctx.fillText(token.text, drawX, baseline);
    } else if (marker && cfg) {
      ctx.fillStyle = bg;
      ctx.fillText(token.text, drawX, baseline);
    } else {
      ctx.fillStyle = kw;
      ctx.fillText(token.text, drawX, baseline);
    }
    ctx.restore();

    // --- decorations (lines & brackets) ---
    if (fam === 'underline' && cfg) {
      const uy = baseline + h * cfg.off;
      strokeDecorLine(ctx, x, uy, w, cfg.style, c, h * cfg.thick);
    } else if (fam === 'strike' && cfg) {
      const sy = baseline - h * .3;
      strokeDecorLine(ctx, x, sy, w, cfg.style, c, h * cfg.thick);
    } else if (fam === 'double' && cfg) {
      const uy = baseline + h * cfg.off;
      strokeDecorLine(ctx, x, uy, w, 'double', c, h * cfg.thick * .85);
    } else if (fam === 'bracket' && cfg) {
      const bw = Math.max(2.5, h * cfg.w), bh = h * cfg.h;
      const m = Math.max(2, h * cfg.m);
      const by = baseline - h * .82, rr = cfg.radius >= 100 ? bw / 2 : Math.min(cfg.radius, bw / 2);
      ctx.fillStyle = c;
      roundRect(ctx, x - m - bw, by, bw, bh, rr); ctx.fill();
      roundRect(ctx, x + w + m, by, bw, bh, rr); ctx.fill();
    } else if (style === 'dotted-water') {
      ctx.save();
      ctx.strokeStyle = kw; ctx.lineWidth = Math.max(2, h * .1); ctx.lineCap = 'round';
      ctx.setLineDash([Math.max(1, h * .07), Math.max(4, h * .14)]);
      const y = baseline + h * .16;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPlain(ctx, token, x, baseline, f, p, isRtl) {
    ctx.save();
    ctx.font = f.base;
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = p.ink || '#f5f1e8';
    ctx.fillText(token.text, isRtl ? x + token.width : x, baseline);
    ctx.restore();
  }

  // 48 layout identities condensed to canvas box width, horizontal shift, vertical bias and split rule.
  function layoutConfig(layout) {
    const name = String(layout || 'centered');
    const cfg = { w: 1, dx: 0, dy: 0, split: false };
    if (name.indexOf('narrow') === 0) cfg.w = name.indexOf('tight') >= 0 ? .66 : name.indexOf('loose') >= 0 ? .82 : .72;
    else if (name.indexOf('wide') === 0) cfg.w = name.indexOf('tight') >= 0 ? .90 : name.indexOf('loose') >= 0 ? 1 : .96;
    else if (name.indexOf('centered') === 0) cfg.w = name.indexOf('tight') >= 0 ? .84 : name.indexOf('wide') >= 0 ? .98 : 1;
    else if (name.indexOf('split') === 0) {
      cfg.w = name.indexOf('narrow') >= 0 ? .78 : name.indexOf('wide') >= 0 ? .98 : .88;
      cfg.split = true;
      if (name === 'split-right') cfg.dx = .03;
    }
    if (name.indexOf('left') === 0) cfg.dx = name.indexOf('deep') >= 0 ? .05 : name.indexOf('soft') >= 0 ? .015 : .03;
    if (name.indexOf('right') === 0) cfg.dx = name.indexOf('deep') >= 0 ? -.05 : name.indexOf('soft') >= 0 ? -.015 : -.03;
    if (name.indexOf('high') >= 0) cfg.dy = name.indexOf('soft') >= 0 ? -.03 : name.indexOf('deep') >= 0 ? -.10 : -.06;
    else if (name.indexOf('low') >= 0) cfg.dy = name.indexOf('soft') >= 0 ? .03 : name.indexOf('deep') >= 0 ? .10 : .06;
    if (name.indexOf('offset-up') === 0) cfg.dy = name.indexOf('deep') >= 0 ? -.10 : name.indexOf('soft') >= 0 ? -.025 : -.055;
    else if (name.indexOf('offset-down') === 0) cfg.dy = name.indexOf('deep') >= 0 ? .10 : name.indexOf('soft') >= 0 ? .025 : .055;
    if (name === 'cradle') { cfg.w = .78; cfg.dy = -.03; }
    else if (name === 'loft') { cfg.w = .86; cfg.dy = -.07; }
    else if (name === 'basin') { cfg.w = .82; cfg.dy = .07; }
    else if (name === 'spine') { cfg.w = .74; cfg.dy = 0; }
    else if (name === 'terrace') { cfg.w = .90; cfg.dy = .04; }
    return cfg;
  }

  async function renderCard(q, ratio) {
    const ratioKey = normalizeExportRatio(ratio);
    const cfg = EXPORT_RATIOS[ratioKey];
    const Wc = cfg.w, Hc = cfg.h;
    const S = exportScale(Wc, Hc);
    const theme = q.theme || {};
    const p = theme.palette || {};
    const typo = theme.typography || {};
    const rtl = q.lang === 'ar';
    const metaWeight = Number(typo.capsWeight) || Number(typo.keywordWeight) || Number(typo.weight) || 400;
    const family = fontFamily(theme);

    if (document.fonts) {
      const sample = String(q.text || '').replace(/<[^>]+>/g, '') + ' ' + String(q.author || '');
      const checks = [
        fontString(typo.weight || 400, typo.style || 'normal', 48, family),
        fontString(metaWeight, 'normal', Math.max(18, Math.round(30 * S)), family)
      ];
      try { await Promise.all(checks.map(f => document.fonts.load(f, sample))); } catch (e) {}
      if (document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Wc; canvas.height = Hc;
    const ctx = canvas.getContext('2d');

    drawSurface(ctx, theme);

    const segs = parseSegments(q.text || '');
    const kwStyle = typo.keywordStyle || 'underline';
    const words = buildWords(segs, kwStyle);
    const lc = layoutConfig(theme.layout);
    const pad = PAD * S;
    const contentW = Wc - pad * 2;
    const boxW = Math.max(360 * S, contentW * lc.w);
    const dxPx = lc.dx * Wc;
    const boxX = pad + dxPx + (contentW - boxW) / 2;
    const maxW = boxW;
    const availH = cfg.blockBottom - cfg.blockTop;
    const fit = fitQuote(ctx, theme, words, maxW, availH, cfg.maxSize);
    let widest = 0;
    for (const line of fit.lines) if (line.width > widest) widest = line.width;
    const centered = cfg.blockTop + Math.max(0, (availH - fit.blockH) / 2);
    const minStart = fit.blockH <= availH ? cfg.blockTop * 0.7 : cfg.blockTop;
    const maxStart = Math.max(minStart, cfg.blockBottom - fit.blockH);
    const yStart = clamp(centered + lc.dy * Hc * 0.5, minStart, maxStart);

    if (lc.split) {
      ctx.save();
      ctx.strokeStyle = rgba(p.accent || p.keyword || '#d4af37', .34);
      ctx.lineWidth = Math.max(1.5, 2 * S);
      const sx = boxX - 18 * S;
      ctx.beginPath(); ctx.moveTo(sx, cfg.blockTop); ctx.lineTo(sx, cfg.blockBottom); ctx.stroke();
      ctx.restore();
    }

    const align = typo.align || 'center';
    const isRtl = rtl;
    let yTop = yStart;
    for (const line of fit.lines) {
      let startX;
      if (align === 'center') startX = boxX + (boxW - line.width) / 2;
      else if (align === 'right') startX = boxX + boxW - line.width;
      else startX = boxX;

      let cursor = isRtl ? startX + line.width : startX;
      const baseline = yTop + fit.size * 0.82;
      for (const token of line.words) {
        if (isRtl) cursor -= token.width;
        if (token.kw) drawKeyword(ctx, token, cursor, baseline, fit.f, p, isRtl);
        else drawPlain(ctx, token, cursor, baseline, fit.f, p, isRtl);
        if (isRtl) cursor -= fit.spaceW;
        else cursor += token.width + fit.spaceW;
      }
      yTop += fit.lineH;
    }

    // Meta block (author + category)
    const ink = p.ink || '#f5f1e8', accent = p.accent || '#d4af37';
    const metaY = Hc - cfg.metaOffset;
    const metaMaxW = contentW;
    ctx.save();
    ctx.fillStyle = rgba(p.keyword || accent, 0.55);
    ctx.fillRect(pad, metaY - 34 * S, 64 * S, Math.max(2, 2 * S));
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textBaseline = 'alphabetic';
    const metaAlign = isRtl || align === 'right' || align === 'center' ? 'center' : 'left';
    const metaX = metaAlign === 'center' ? Wc / 2 : pad;
    ctx.textAlign = metaAlign;
    let authorSize = Math.max(18, Math.round(30 * S));
    ctx.font = fontString(metaWeight, 'normal', authorSize, fit.f.family);
    while (authorSize > 14 && ctx.measureText(q.author || '').width > metaMaxW) {
      authorSize -= 2;
      ctx.font = fontString(metaWeight, 'normal', authorSize, fit.f.family);
    }
    ctx.fillStyle = accent;
    ctx.fillText(q.author || '', metaX, metaY + 8 * S);
    const catFont = sz => '500 ' + sz + "px 'Space Grotesk', sans-serif";
    let catSize = Math.max(13, Math.round(20 * S));
    const catText = String(q.category || '').toUpperCase();
    ctx.font = catFont(catSize);
    while (catSize > 11 && ctx.measureText(catText).width > metaMaxW) {
      catSize -= 1;
      ctx.font = catFont(catSize);
    }
    ctx.fillStyle = rgba(ink, 0.62);
    if (rtl) ctx.fillText(catText, metaX, metaY + 52 * S);
    else {
      ctx.save();
      if (isRtl) { ctx.direction = 'rtl'; }
      ctx.fillText(catText, metaX, metaY + 52 * S);
      ctx.restore();
    }
    ctx.restore();

    // Footer
    const footerY = Hc - cfg.footerOffset;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.direction = 'ltr';
    const footFont = sz => '600 ' + sz + "px 'Space Grotesk', sans-serif";
    let footSize = Math.max(11, Math.round(16 * S));
    const tag = String(theme.surfaceBand || '').toUpperCase() + ' / ' + String(theme.scene && theme.scene.name || '').toUpperCase();
    ctx.font = footFont(footSize);
    while (footSize > 10 && ctx.measureText('QUOTE ME').width + ctx.measureText(tag).width + 24 * S > contentW) {
      footSize -= 1;
      ctx.font = footFont(footSize);
    }
    ctx.fillStyle = rgba(ink, 0.45);
    ctx.fillText('QUOTE ME', pad, footerY);
    ctx.textAlign = 'right';
    ctx.fillStyle = rgba(ink, 0.34);
    ctx.fillText(tag, Wc - pad, footerY);
    ctx.restore();

    drawFrame(ctx, theme);

    const rawText = String(q.text || '');
    const segText = segs.map(s => s.t).join('');
    const diaRe = /[\u064B-\u0652\u0670\u06D6-\u06ED]/g;
    canvas._qmMeta = {
      id: q.id,
      ratio: ratioKey,
      width: Wc,
      height: Hc,
      scale: S,
      fontSize: fit.size,
      lines: fit.lines.length,
      blockH: fit.blockH,
      widest,
      maxW,
      boxX,
      boxRight: boxX + boxW,
      yStart,
      blockTop: cfg.blockTop,
      blockBottom: cfg.blockBottom,
      metaY,
      footerY,
      overflowW: widest > maxW + 1,
      overflowH: yStart + fit.blockH > cfg.blockBottom + 1,
      rtl,
      metaWeight,
      metaSize: authorSize,
      catSize,
      footSize,
      diacriticsSrc: (rawText.match(diaRe) || []).length,
      diacriticsRendered: (segText.match(diaRe) || []).length,
      fontFamily: family,
      renderedText: segText,
      author: q.author || '',
      category: q.category || ''
    };
    return canvas;
  }

  async function exportCard(q, ratio) {
    const ratioKey = normalizeExportRatio(ratio);
    const canvas = await renderCard(q, ratioKey);
    const link = document.createElement('a');
    link.download = 'quote-' + q.id + '-' + ratioKey.replace(':', 'x') + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    return canvas;
  }

  window.EXPORT_RATIOS = EXPORT_RATIOS;
  window.DEFAULT_EXPORT_RATIO = DEFAULT_EXPORT_RATIO;
  window.normalizeExportRatio = normalizeExportRatio;
  window.__renderCard = renderCard;
  window.exportCard = exportCard;
})();
