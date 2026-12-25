// Quote Me v9 shareable image-card export (PNG).
// The card mirrors the on-screen theme: surface mode, palette, typography, keyword style, frame.
(function () {
  'use strict';

  const W = 1080, H = 1350, PAD = 96;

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

  function rgba(hex, a) {
    const h = String(hex || '#000000').replace('#', '');
    let r, g, b;
    if (h.length === 3) {
      r = parseInt(h[0] + h[0], 16); g = parseInt(h[1] + h[1], 16); b = parseInt(h[2] + h[2], 16);
    } else {
      r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
    }
    if (isNaN(r) || isNaN(g) || isNaN(b)) { r = 0; g = 0; b = 0; }
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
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
  function drawSurface(ctx, theme) {
    const p = theme.palette || {};
    const bg = p.bg || '#0a0a0f', surface = p.surface || '#13131a', accent = p.accent || '#d4af37', keyword = p.keyword || accent;
    const mode = theme.surfaceMode || 'flat';
    const band = theme.surfaceBand || '';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (mode === 'gradient') {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, bg); g.addColorStop(0.56, surface); g.addColorStop(1, rgba(accent, 0.32));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (mode === 'mesh') {
      const blobs = [
        [W * 0.12, H * 0.14, W * 0.62, accent, 0.2],
        [W * 0.88, H * 0.82, W * 0.58, keyword, 0.16],
        [W * 0.74, H * 0.1, W * 0.46, surface, 0.85],
        [W * 0.2, H * 0.9, W * 0.5, surface, 0.6]
      ];
      for (const b of blobs) {
        const rg = ctx.createRadialGradient(b[0], b[1], 20, b[0], b[1], b[2]);
        rg.addColorStop(0, rgba(b[3], b[4])); rg.addColorStop(1, rgba(b[3], 0));
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      }
    } else if (mode === 'framed') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, rgba(surface, 0.72)); g.addColorStop(0.34, rgba(surface, 0)); g.addColorStop(0.7, rgba(surface, 0)); g.addColorStop(1, rgba(surface, 0.5));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (mode === 'split') {
      ctx.save();
      ctx.fillStyle = surface;
      ctx.beginPath();
      ctx.moveTo(W * 0.556, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.62, H); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(accent, 0.5); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W * 0.556, 0); ctx.lineTo(W * 0.62, H); ctx.stroke();
      ctx.restore();
    } else if (mode === 'vignette') {
      const rg = ctx.createRadialGradient(W / 2, H * 0.46, 80, W / 2, H * 0.46, W * 0.8);
      rg.addColorStop(0, surface); rg.addColorStop(0.72, bg); rg.addColorStop(1, bg);
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, bg); g.addColorStop(1, surface);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    // Band texture hints
    ctx.save();
    if (band === 'archival-bone') {
      ctx.strokeStyle = rgba('#1e1914', 0.05); ctx.lineWidth = 1;
      for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    } else if (band === 'warm-parchment') {
      ctx.strokeStyle = rgba('#785028', 0.05); ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 5) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    } else if (band === 'newsprint') {
      ctx.strokeStyle = rgba('#141414', 0.04); ctx.lineWidth = 1;
      for (let x = -H; x < W; x += 7) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); }
    } else if (band === 'industrial-concrete') {
      ctx.strokeStyle = rgba('#ffffff', 0.035); ctx.lineWidth = 1;
      for (let y = 0; y < H; y += 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    } else if (band === 'sky-wash') {
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.5);
      g.addColorStop(0, rgba('#ffffff', 0.26)); g.addColorStop(1, rgba('#ffffff', 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.5);
    }
    ctx.restore();
  }

  // ---------- Frame ----------
  function drawFrame(ctx, theme) {
    const p = theme.palette || {};
    const border = p.border || '#2a2a3d', keyword = p.keyword || '#d4af37';
    const frame = theme.frame || 'none';
    const g = 42;
    ctx.save();
    if (theme.surfaceMode === 'framed') {
      ctx.strokeStyle = rgba(border, 0.85); ctx.lineWidth = 1.5;
      ctx.strokeRect(26, 26, W - 52, H - 52);
    }
    if (frame === 'hairline') {
      ctx.strokeStyle = rgba(border, 0.9); ctx.lineWidth = 1.5;
      ctx.strokeRect(g, g, W - g * 2, H - g * 2);
    } else if (frame === 'double') {
      ctx.strokeStyle = rgba(border, 0.92); ctx.lineWidth = 1.5;
      ctx.strokeRect(g, g, W - g * 2, H - g * 2);
      ctx.strokeStyle = rgba(border, 0.5); ctx.lineWidth = 1;
      ctx.strokeRect(g - 12, g - 12, W - (g - 12) * 2, H - (g - 12) * 2);
    } else if (frame === 'corner') {
      const len = 64, x0 = 34, y0 = 34, x1 = W - 34, y1 = H - 34;
      ctx.strokeStyle = rgba(keyword, 0.85); ctx.lineWidth = 3;
      const corners = [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]];
      for (const c of corners) {
        ctx.beginPath(); ctx.moveTo(c[0] + c[2] * len, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * len); ctx.stroke();
      }
    } else if (frame === 'bracket') {
      ctx.strokeStyle = rgba(keyword, 0.9); ctx.lineWidth = 3;
      for (const side of [0, 1]) {
        const x = side ? W - 38 : 38, d = side ? -1 : 1;
        ctx.beginPath(); ctx.moveTo(x + d * 24, 38); ctx.lineTo(x, 38); ctx.lineTo(x, H - 38); ctx.lineTo(x + d * 24, H - 38); ctx.stroke();
      }
    } else if (frame === 'rule-top' || frame === 'rule-bottom') {
      const y = frame === 'rule-top' ? g : H - g;
      const grd = ctx.createLinearGradient(PAD, y, W - PAD, y);
      grd.addColorStop(0, keyword); grd.addColorStop(0.6, rgba(keyword, 0.4)); grd.addColorStop(1, rgba(keyword, 0));
      ctx.fillStyle = grd; ctx.fillRect(PAD, y - 1.5, W - PAD * 2, 3);
    } else if (frame === 'side-bar') {
      const grd = ctx.createLinearGradient(0, PAD, 0, H - PAD);
      grd.addColorStop(0, keyword); grd.addColorStop(1, rgba(p.accent || keyword, 0.55));
      ctx.fillStyle = grd; ctx.fillRect(40, PAD, 5, H - PAD * 2);
    } else if (frame === 'ticket') {
      ctx.strokeStyle = rgba(keyword, 0.6); ctx.lineWidth = 2; ctx.setLineDash([12, 10]);
      roundRect(ctx, 36, 36, W - 72, H - 72, 22); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = p.bg || '#000'; ctx.strokeStyle = rgba(keyword, 0.6);
      ctx.beginPath(); ctx.arc(36, H / 2, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (frame === 'stamp') {
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.rotate(-1.1 * Math.PI / 180);
      ctx.strokeStyle = rgba(keyword, 0.55); ctx.lineWidth = 4;
      ctx.strokeRect(-(W / 2 - 44), -(H / 2 - 44), W - 88, H - 88);
      ctx.restore();
    } else if (frame === 'arch') {
      ctx.strokeStyle = rgba(border, 0.88); ctx.lineWidth = 1.5;
      ctx.beginPath();
      const x0 = 40, x1 = W - 40, yTop = 40, yBot = H - 40, r = 260;
      ctx.moveTo(x0, yBot); ctx.lineTo(x0, yTop + r);
      ctx.arcTo(x0, yTop, x0 + r, yTop, r);
      ctx.lineTo(x1 - r, yTop);
      ctx.arcTo(x1, yTop, x1, yTop + r, r);
      ctx.lineTo(x1, yBot); ctx.closePath(); ctx.stroke();
    } else if (frame === 'grid') {
      ctx.strokeStyle = rgba(p.ink || '#ffffff', 0.07); ctx.lineWidth = 1;
      for (let x = 48; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, H - 40); ctx.stroke(); }
      for (let y = 48; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(W - 40, y); ctx.stroke(); }
      ctx.strokeStyle = rgba(border, 0.65); ctx.lineWidth = 1.5;
      ctx.strokeRect(38, 38, W - 76, H - 76);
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
    const kw = fontString(kwStyle === 'caps' ? 800 : (weight >= 700 ? weight : Math.max(700, weight)), kwStyle === 'italic' ? 'italic' : style, kwStyle === 'caps' ? Math.round(size * 0.84) : size, family);
    // Keep the keyword draw size consistent with the measured font (caps is smaller).
    const kwSize = kwStyle === 'caps' ? Math.round(size * 0.84) : size;
    return { family, weight, style, base, kw, kwSize, kwStyle };
  }

  function wrapLines(ctx, words, f, maxW) {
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

  function fitQuote(ctx, theme, words, maxW, maxH) {
    const lh = Math.min(1.7, Math.max(1.08, Number(theme.typography && theme.typography.lineHeight) || 1.3));
    for (let size = 70; size >= 36; size -= 2) {
      const f = fontsFor(theme, size);
      const { lines, spaceW } = wrapLines(ctx, words, f, maxW);
      const lineH = size * lh;
      const blockH = lines.length * lineH;
      if (blockH <= maxH || size === 36) return { size, f, lines, spaceW, lineH, blockH };
    }
  }

  function drawKeyword(ctx, token, x, baseline, f, p, isRtl) {
    const style = f.kwStyle;
    const kw = p.keyword || '#d4af37', accent = p.accent || kw, bg = p.bg || '#000';
    const w = token.width, h = f.kwSize;
    ctx.save();
    ctx.font = f.kw;
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    const drawX = isRtl ? x + w : x;

    if (style === 'highlight') {
      ctx.fillStyle = rgba(kw, 0.34);
      ctx.fillRect(x - 4, baseline - h * 0.44, w + 8, h * 0.5);
    } else if (style === 'marker') {
      ctx.fillStyle = kw;
      ctx.fillRect(x - 6, baseline - h * 0.82, w + 12, h * 1.02);
    } else if (style === 'pill') {
      ctx.fillStyle = rgba(kw, 0.16);
      roundRect(ctx, x - h * 0.55, baseline - h * 0.95, w + h * 1.1, h * 1.24, h * 0.62);
      ctx.fill();
      ctx.strokeStyle = rgba(kw, 0.6); ctx.lineWidth = Math.max(1.5, h * 0.035); ctx.stroke();
    } else if (style === 'box') {
      ctx.strokeStyle = kw; ctx.lineWidth = Math.max(1.5, h * 0.04);
      roundRect(ctx, x - h * 0.32, baseline - h * 0.94, w + h * 0.64, h * 1.22, h * 0.14);
      ctx.stroke();
    } else if (style === 'inset') {
      ctx.fillStyle = rgba(kw, 0.1);
      roundRect(ctx, x - h * 0.32, baseline - h * 0.94, w + h * 0.64, h * 1.22, h * 0.14);
      ctx.fill();
      ctx.fillStyle = rgba(kw, 0.22);
      ctx.fillRect(x - h * 0.32, baseline + h * 0.14, w + h * 0.64, h * 0.14);
    }

    if (style === 'marker') ctx.fillStyle = bg;
    else if (style === 'ghost') ctx.fillStyle = 'rgba(0,0,0,0)';
    else if (style === 'gradient' || style === 'split') {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      if (style === 'split') { g.addColorStop(0, kw); g.addColorStop(0.5, kw); g.addColorStop(0.5, accent); g.addColorStop(1, accent); }
      else { g.addColorStop(0, kw); g.addColorStop(0.52, accent); g.addColorStop(1, kw); }
      ctx.fillStyle = g;
    } else ctx.fillStyle = kw;

    if (style === 'ghost') {
      ctx.strokeStyle = kw; ctx.lineWidth = Math.max(1.6, h * 0.045);
      ctx.strokeText(token.text, drawX, baseline);
    } else if (style === 'offset') {
      ctx.fillStyle = rgba(accent, 0.72);
      ctx.fillText(token.text, drawX + h * 0.075, baseline + h * 0.075);
      ctx.fillStyle = rgba(kw, 0.32);
      ctx.fillText(token.text, drawX + h * 0.15, baseline + h * 0.15);
      ctx.fillStyle = kw;
      ctx.fillText(token.text, drawX, baseline);
    } else {
      if (style === 'marker') { ctx.fillStyle = bg; ctx.fillText(token.text, drawX, baseline); }
      else ctx.fillText(token.text, drawX, baseline);
    }

    const uy = baseline + h * 0.2;
    ctx.strokeStyle = kw;
    ctx.fillStyle = kw;
    if (style === 'underline') {
      ctx.lineWidth = Math.max(2, h * 0.07);
      ctx.beginPath(); ctx.moveTo(x, uy); ctx.lineTo(x + w, uy); ctx.stroke();
    } else if (style === 'double') {
      ctx.lineWidth = Math.max(1.6, h * 0.045);
      ctx.beginPath(); ctx.moveTo(x, uy); ctx.lineTo(x + w, uy); ctx.moveTo(x, uy + h * 0.11); ctx.lineTo(x + w, uy + h * 0.11); ctx.stroke();
    } else if (style === 'dotted') {
      ctx.lineWidth = Math.max(2, h * 0.06);
      ctx.setLineDash([h * 0.08, h * 0.1]);
      ctx.beginPath(); ctx.moveTo(x, uy); ctx.lineTo(x + w, uy); ctx.stroke();
      ctx.setLineDash([]);
    } else if (style === 'strike') {
      ctx.lineWidth = Math.max(2, h * 0.065);
      ctx.beginPath(); ctx.moveTo(x, baseline - h * 0.3); ctx.lineTo(x + w, baseline - h * 0.3); ctx.stroke();
    } else if (style === 'bracket') {
      const bw = Math.max(3, h * 0.09), bh = h * 0.86;
      ctx.fillRect(x - h * 0.24, baseline - h * 0.82, bw, bh);
      ctx.fillRect(x + w + h * 0.24 - bw, baseline - h * 0.82, bw, bh);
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

  async function renderCard(q) {
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (e) {}
    }
    const Wc = W, Hc = H;
    const canvas = document.createElement('canvas');
    canvas.width = Wc; canvas.height = Hc;
    const ctx = canvas.getContext('2d');
    const theme = q.theme || {};
    const p = theme.palette || {};
    const typo = theme.typography || {};
    const rtl = q.lang === 'ar';

    drawSurface(ctx, theme);

    const segs = parseSegments(q.text || '');
    const kwStyle = typo.keywordStyle || 'underline';
    const words = buildWords(segs, kwStyle);
    const maxW = Wc - PAD * 2;
    const fit = fitQuote(ctx, theme, words, maxW, Hc - 560);
    const blockTop = 170;
    const blockBottom = Hc - 320;
    const yStart = blockTop + Math.max(0, (blockBottom - blockTop - fit.blockH) / 2);

    const align = typo.align || 'center';
    const isRtl = rtl;
    let yTop = yStart;
    for (const line of fit.lines) {
      let startX;
      if (align === 'center') startX = (Wc - line.width) / 2;
      else if (align === 'right') startX = Wc - PAD - line.width;
      else startX = PAD;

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
    const metaY = Hc - 232;
    ctx.save();
    ctx.fillStyle = rgba(p.keyword || accent, 0.55);
    ctx.fillRect(PAD, metaY - 34, 64, 2);
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textBaseline = 'alphabetic';
    const metaAlign = isRtl || align === 'right' || align === 'center' ? 'center' : 'left';
    const metaX = metaAlign === 'center' ? Wc / 2 : PAD;
    ctx.textAlign = metaAlign;
    ctx.font = fontString(600, 'normal', 30, fit.f.family);
    ctx.fillStyle = accent;
    ctx.fillText(q.author || '', metaX, metaY + 8);
    ctx.font = "500 20px 'Space Grotesk', sans-serif";
    ctx.fillStyle = rgba(ink, 0.62);
    const catText = String(q.category || '').toUpperCase();
    if (rtl) ctx.fillText(catText, metaX, metaY + 52);
    else {
      ctx.save();
      if (isRtl) { ctx.direction = 'rtl'; }
      ctx.fillText(catText, metaX, metaY + 52);
      ctx.restore();
    }
    ctx.restore();

    // Footer
    ctx.save();
    ctx.font = "600 16px 'Space Grotesk', sans-serif";
    ctx.fillStyle = rgba(ink, 0.45);
    ctx.textAlign = 'left';
    ctx.direction = 'ltr';
    ctx.fillText('QUOTE ME', PAD, Hc - 58);
    ctx.textAlign = 'right';
    const tag = String(theme.surfaceBand || '').toUpperCase() + ' / ' + String(theme.scene && theme.scene.name || '').toUpperCase();
    ctx.fillStyle = rgba(ink, 0.34);
    ctx.fillText(tag, Wc - PAD, Hc - 58);
    ctx.restore();

    drawFrame(ctx, theme);
    return canvas;
  }

  async function exportCard(q) {
    const canvas = await renderCard(q);
    const link = document.createElement('a');
    link.download = 'quote-' + q.id + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  window.__renderCard = renderCard;
  window.exportCard = exportCard;
})();
