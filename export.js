// Shareable image-card export (PNG).
(function () {
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // strip tags but keep keyword markers
  function parseSegments(text) {
    const segs = [];
    const re = /<span class="keyword">(.*?)<\/span>|([^<]+)/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m[1] !== undefined) segs.push({ t: m[1], kw: true });
      else if (m[2]) segs.push({ t: m[2], kw: false });
    }
    return segs;
  }

  async function exportCard(q) {
    const W = 1080, H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const p = q.theme.palette;
    const rtl = q.lang === 'ar';

    // background gradient
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, p.bg);
    g.addColorStop(1, p.surface);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // subtle accent glow
    const rg = ctx.createRadialGradient(W / 2, H * 0.4, 50, W / 2, H * 0.4, 600);
    rg.addColorStop(0, p.accent + '33');
    rg.addColorStop(1, 'transparent');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // font
    const quoteFont = (window.FONT_MAP && window.FONT_MAP[(q.theme.typography && q.theme.typography.font) || q.theme.fontStyle]) ? window.FONT_MAP[(q.theme.typography && q.theme.typography.font) || q.theme.fontStyle] : 'serif';
    const size = 62;
    ctx.font = `400 ${size}px ${quoteFont}`;
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.textBaseline = 'top';
    ctx.direction = rtl ? 'rtl' : 'ltr';

    const segs = parseSegments(q.text);
    // build words with keyword flags
    const plain = segs.map(s => s.t).join('');
    // wrap text
    const maxWidth = W - 160;
    const lines = [];
    let current = [];
    // tokenize by spaces preserving segments
    // We'll do char-by-char wrap approximating by words
    const words = plain.split(/(\s+)/);
    // map each word to keyword flag by checking original segs
    // simpler: rebuild string then wrap using measureText on whole candidate
    function wrap(text) {
      const words2 = text.split(' ');
      const out = [];
      let line = '';
      for (const w of words2) {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > maxWidth && line) {
          out.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) out.push(line);
      return out;
    }
    // Need keyword coloring per word; track which words are keywords.
    // Build array of word objects
    const wordObjs = [];
    for (const seg of segs) {
      const parts = seg.t.split(/(\s+)/);
      for (const pt of parts) {
        if (pt === '') continue;
        wordObjs.push({ text: pt, kw: seg.kw });
      }
    }
    // group into lines by measuring
    let lineWords = [];
    let lineWidth = 0;
    const linesArr = [];
    for (const w of wordObjs) {
      const space = lineWords.length ? ' ' : '';
      const testWidth = ctx.measureText(lineWords.map(x=>x.text).join(' ') + space + w.text).width;
      if (testWidth > maxWidth && lineWords.length) {
        linesArr.push(lineWords);
        lineWords = [w];
      } else {
        lineWords.push(w);
      }
    }
    if (lineWords.length) linesArr.push(lineWords);

    let y = 200;
    const lineH = size * 1.35;
    for (const lw of linesArr) {
      // compute x start
      const totalW = lw.reduce((a, w, idx) => a + ctx.measureText(w.text + (idx < lw.length - 1 ? ' ' : '')).width, 0);
      let x = rtl ? W - 80 : 80;
      if (rtl) x = W - 80 - totalW;
      for (let i = 0; i < lw.length; i++) {
        const w = lw[i];
        ctx.fillStyle = w.kw ? p.accent : '#f5f1e8';
        ctx.font = `${w.kw ? 700 : 400} ${size}px ${quoteFont}`;
        ctx.fillText(w.text, x, y);
        x += ctx.measureText(w.text).width;
        if (i < lw.length - 1) {
          ctx.fillStyle = '#f5f1e8';
          ctx.fillText(' ', x, y);
          x += ctx.measureText(' ').width;
        }
      }
      y += lineH;
    }

    // author
    y += 40;
    ctx.font = `600 30px ${quoteFont}`;
    ctx.fillStyle = p.accent;
    ctx.textAlign = rtl ? 'right' : 'left';
    const ax = rtl ? W - 80 : 80;
    ctx.fillText(q.author, ax, y);
    // category
    y += 46;
    ctx.font = `400 22px 'Space Grotesk', sans-serif`;
    ctx.fillStyle = 'rgba(245,241,232,0.55)';
    ctx.fillText(q.category.toUpperCase(), ax, y);

    // footer brand
    ctx.font = `400 18px 'Space Grotesk', sans-serif`;
    ctx.fillStyle = 'rgba(245,241,232,0.35)';
    ctx.textAlign = 'center';
    ctx.fillText('Quote Me', W / 2, H - 60);

    // download
    const link = document.createElement('a');
    link.download = `quote-${q.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  window.exportCard = exportCard;
})();
