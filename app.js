(function () {
  'use strict';

  const FONT_MAP = {
    arAmiri: "'Amiri', serif",
    arCairo: "'Cairo', sans-serif",
    arTajawal: "'Tajawal', sans-serif",
    arReemKufi: "'Reem Kufi', sans-serif",
    arElMessiri: "'El Messiri', sans-serif",
    arMarkazi: "'Markazi Text', serif",
    arNotoKufi: "'Noto Kufi Arabic', sans-serif",
    arPlexArabic: "'IBM Plex Sans Arabic', sans-serif",
    arArefRuqaa: "'Aref Ruqaa', serif",
    arLalezar: "'Lalezar', cursive",
    arAlmarai: "'Almarai', sans-serif",
    arChanga: "'Changa', sans-serif",
    arHarmattan: "'Harmattan', sans-serif",
    arLateef: "'Lateef', serif",
    arMada: "'Mada', sans-serif",
    arMarhey: "'Marhey', cursive",
    arNotoNaskh: "'Noto Naskh Arabic', serif",
    arNotoSans: "'Noto Sans Arabic', sans-serif",
    arRakkas: "'Rakkas', cursive",
    arScheherazade: "'Scheherazade New', serif",
    arKufam: "'Kufam', sans-serif",
    arAlexandria: "'Alexandria', sans-serif",
    arReadex: "'Readex Pro', sans-serif",
    arArefInk: "'Aref Ruqaa Ink', serif",
    enPlayfair: "'Playfair Display', serif",
    enCinzel: "'Cinzel', serif",
    enSpace: "'Space Grotesk', sans-serif",
    enFraunces: "'Fraunces', serif",
    enDMSerif: "'DM Serif Display', serif",
    enLibre: "'Libre Baskerville', serif",
    enBebas: "'Bebas Neue', sans-serif",
    enCormorant: "'Cormorant Garamond', serif",
    enPlexMono: "'IBM Plex Mono', monospace",
    enSyne: "'Syne', sans-serif",
    enArchivo: "'Archivo Black', sans-serif",
    enBodoni: "'Bodoni Moda', serif",
    enSpectral: "'Spectral', serif",
    enLora: "'Lora', serif",
    enCrimson: "'Crimson Pro', serif",
    enOrbitron: "'Orbitron', sans-serif",
    enOswald: "'Oswald', sans-serif",
    enAnton: "'Anton', sans-serif",
    enAbril: "'Abril Fatface', serif",
    enItaliana: "'Italiana', serif",
    enMarcellus: "'Marcellus', serif",
    enPrata: "'Prata', serif",
    enYeseva: "'Yeseva One', serif",
    enUnbounded: "'Unbounded', sans-serif"
  };
  window.FONT_MAP = FONT_MAP;

  const BAND_TIERS = {
    dark: [
      'void-eclipse', 'indigo-web', 'charcoal-ticket', 'plum-starfield', 'oxblood-fault', 'forest-smoke',
      'indigo-skyline', 'void-waveform', 'oxblood-prism', 'plum-orbit', 'charcoal-embers', 'void-orbit',
      'plum-bokeh', 'forest-nebula', 'oxblood-moire', 'charcoal-sunburst', 'forest-glass', 'indigo-spark'
    ],
    mid: [
      'slate-tide', 'concrete-grid', 'sage-topo', 'seaglass-roots', 'ochre-halftone', 'seaglass-compass',
      'concrete-weave', 'slate-arcs', 'concrete-hatch', 'ochre-ledger', 'ochre-burst', 'seaglass-rain',
      'sage-sprout', 'slate-bars', 'sage-shafts'
    ],
    light: [
      'parchment-ember', 'sky-ripple', 'newsprint-blocks', 'bone-circuit', 'blush-ripples', 'parchment-ink',
      'bone-fibers', 'newsprint-matrix', 'bone-geometry', 'sky-aurora', 'newsprint-mesh', 'blush-shutter',
      'sky-ribbon', 'parchment-pixels', 'blush-dust'
    ]
  };
  function tierOfBand(band) {
    for (const tier of Object.keys(BAND_TIERS)) {
      if (BAND_TIERS[tier].indexOf(band) >= 0) return tier;
    }
    return 'dark';
  }

  const root = document.documentElement;
  const stage = document.getElementById('stage');
  const quoteWrap = document.getElementById('quote-wrap');
  const quoteText = document.getElementById('quote-text');
  const quoteAuthor = document.getElementById('quote-author');
  const quoteCategory = document.getElementById('quote-category');
  const rerollBtn = document.getElementById('reroll-btn');
  const copyBtn = document.getElementById('copy-btn');
  const toast = document.getElementById('toast');
  const filterBtns = document.querySelectorAll('.filter-btn');

  // Strict per-language scramble alphabets. No cross-script glyphs ever enter a pool.
  const SCRAMBLE_POOLS = {
    ar: 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي',
    en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
  };
  const LETTER_RE = /\p{L}/u;

  const CHAR_ANIMS = new Set(['decipher', 'typewriter-pulse', 'typewriter-glow', 'decipher-echo']);
  const DECIPHER_ANIMS = new Set(['decipher', 'decipher-echo']);
  const TYPEWRITER_ANIMS = new Set(['typewriter-pulse', 'typewriter-glow']);
  function isCharAnim(anim) { return CHAR_ANIMS.has(anim); }
  function isDecipherAnim(anim) { return DECIPHER_ANIMS.has(anim); }
  function isTypewriterAnim(anim) { return TYPEWRITER_ANIMS.has(anim); }

  let filter = 'all'; // all | ar | en
  let current = null;
  let busy = false;

  // ---------- Lifecycle tracking ----------
  // Every timer / RAF / interval created for a render is registered here and
  // cancelled before the next render or reroll starts. Nothing survives a reroll.
  let runToken = 0;
  const activeTimers = new Set();
  const activeRafs = new Set();
  const activeIntervals = new Set();

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function later(fn, ms) {
    const token = runToken;
    const id = setTimeout(() => {
      activeTimers.delete(id);
      if (token !== runToken) return;
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  }

  function nextFrame(fn) {
    const token = runToken;
    const id = requestAnimationFrame(() => {
      activeRafs.delete(id);
      if (token !== runToken) return;
      fn();
    });
    activeRafs.add(id);
    return id;
  }

  function every(fn, ms) {
    const token = runToken;
    const id = setInterval(() => {
      if (token !== runToken) {
        clearInterval(id);
        activeIntervals.delete(id);
        return;
      }
      fn();
    }, ms);
    activeIntervals.add(id);
    return id;
  }

  function cancelAllPending() {
    runToken++;
    for (const id of activeTimers) clearTimeout(id);
    for (const id of activeRafs) cancelAnimationFrame(id);
    for (const id of activeIntervals) clearInterval(id);
    activeTimers.clear();
    activeRafs.clear();
    activeIntervals.clear();
  }

  // ---------- Secondary pointer state (CSS vars --px / --py / --pointer-mag) ----------
  let pointerRaf = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerQueued = false;

  function queuePointer(x, y) {
    pointerX = x;
    pointerY = y;
    pointerQueued = true;
    if (pointerRaf) return;
    pointerRaf = requestAnimationFrame(() => {
      pointerRaf = 0;
      if (!pointerQueued) return;
      pointerQueued = false;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = clamp((pointerX / w - 0.5) * 2, -1, 1);
      const ny = clamp((pointerY / h - 0.5) * 2, -1, 1);
      stage.style.setProperty('--px', nx.toFixed(3));
      stage.style.setProperty('--py', ny.toFixed(3));
      stage.style.setProperty('--pointer-mag', Math.min(1, Math.hypot(nx, ny)).toFixed(3));
    });
  }

  function resetPointerState() {
    if (pointerRaf) { cancelAnimationFrame(pointerRaf); pointerRaf = 0; }
    pointerQueued = false;
    stage.style.setProperty('--px', '0');
    stage.style.setProperty('--py', '0');
    stage.style.setProperty('--pointer-mag', '0');
  }

  // ---------- Smart Shuffle state (localStorage) ----------
  function seenKey(f) { return 'qm_seen_' + f; }
  function loadSeen(f) {
    try { return new Set(JSON.parse(localStorage.getItem(seenKey(f)) || '[]')); }
    catch (e) { return new Set(); }
  }
  function saveSeen(f, set) {
    try { localStorage.setItem(seenKey(f), JSON.stringify([...set])); } catch (e) {}
  }

  function poolFor(f) {
    if (f === 'all') return window.QUOTES.slice();
    return window.QUOTES.filter(q => q.lang === f);
  }

  function pickNext(f) {
    const pool = poolFor(f);
    const seen = loadSeen(f);
    let available = pool.filter(q => !seen.has(q.id));
    if (available.length === 0) {
      seen.clear();
      saveSeen(f, seen);
      available = pool.slice();
    }
    const choice = available[Math.floor(Math.random() * available.length)];
    seen.add(choice.id);
    saveSeen(f, seen);
    return choice;
  }

  // ---------- DOM helpers ----------
  function plainText(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent;
  }

  function scramblePoolFor(lang) {
    return SCRAMBLE_POOLS[lang === 'ar' ? 'ar' : 'en'];
  }

  // Wrap words in text nodes, preserving element nodes (e.g. keyword spans).
  function wrapWords(rootEl) {
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
    const textNodes = [];
    let n;
    while ((n = walker.nextNode())) textNodes.push(n);
    for (const tn of textNodes) {
      const text = tn.textContent;
      if (!text.trim()) continue;
      const parts = text.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      for (const part of parts) {
        if (part === '') continue;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
        } else {
          const sp = document.createElement('span');
          sp.className = 'word';
          sp.textContent = part;
          frag.appendChild(sp);
        }
      }
      tn.parentNode.replaceChild(frag, tn);
    }
  }

  // Wrap graphemes in .char spans inside text nodes, keeping keyword spans intact.
  function wrapCharsInHtml(html, lang) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const locale = lang === 'ar' ? 'ar' : 'en';
    function splitGraphemes(text) {
      try {
        if (typeof Intl !== 'undefined' && Intl.Segmenter) {
          const seg = new Intl.Segmenter(locale, { granularity: 'grapheme' });
          return [...seg.segment(text)].map(s => s.segment);
        }
      } catch (e) {}
      return Array.from(text);
    }
    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const ch of splitGraphemes(node.textContent)) {
          const sp = document.createElement('span');
          sp.className = 'char';
          sp.dataset.ch = ch;
          sp.textContent = ch;
          frag.appendChild(sp);
        }
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        Array.from(node.childNodes).forEach(walk);
      }
    }
    Array.from(tmp.childNodes).forEach(walk);
    return tmp.innerHTML;
  }

  // ---------- Theme application ----------
  function applyTheme(q) {
    const theme = q.theme || {};
    const p = theme.palette || {};
    const typo = theme.typography || {};
    const motion = theme.motion || {};
    const scene = theme.scene || {};
    const interaction = theme.interaction || {};
    const tier = tierOfBand(theme.surfaceBand);
    const rs = root.style;
    const setVar = (k, v) => { if (v !== undefined && v !== null && v !== '') rs.setProperty(k, String(v)); };

    setVar('--bg', p.bg || '#0a0a0f');
    setVar('--surface', p.surface || '#13131a');
    setVar('--ink', p.ink || '#f5f1e8');
    setVar('--keyword', p.keyword || '#d4af37');
    setVar('--accent', p.accent || '#d4af37');
    setVar('--border', p.border || '#2a2a3d');

    const fontKey = typo.font || 'enSpace';
    setVar('--font-quote', FONT_MAP[fontKey] || typo.fontFamily || FONT_MAP.enSpace);
    setVar('--font-main', q.lang === 'ar' ? "'Cairo', sans-serif" : "'Space Grotesk', sans-serif");
    setVar('--quote-weight', typo.weight || 400);
    setVar('--quote-style', typo.style || 'normal');
    setVar('--quote-tracking', typo.tracking || '0.01em');
    setVar('--quote-leading', typo.lineHeight || 1.35);
    setVar('--quote-align', typo.align || 'center');
    setVar('--keyword-weight', typo.keywordWeight || 700);
    setVar('--caps-weight', typo.capsWeight || 800);

    setVar('--enter-ms', (Number(motion.enterMs) || 800) + 'ms');
    setVar('--stagger-ms', (Number(motion.staggerMs) || 50) + 'ms');
    setVar('--ease', motion.easing || 'cubic-bezier(.2,.8,.2,1)');
    setVar('--exit-ms', (Number(motion.exitMs) || 420) + 'ms');

    root.dataset.band = theme.surfaceBand || '';
    root.dataset.surfaceMode = theme.surfaceMode || 'flat';
    root.dataset.tier = tier;
    root.dataset.quoteId = q.id;

    stage.dataset.quoteId = q.id;
    stage.dataset.lang = q.lang;
    stage.dataset.mood = theme.mood || '';
    stage.dataset.scene = scene.name || '';
    stage.dataset.surfaceBand = theme.surfaceBand || '';
    stage.dataset.surfaceMode = theme.surfaceMode || 'flat';
    stage.dataset.tier = tier;
    stage.dataset.frame = theme.frame || 'none';
    stage.dataset.layout = theme.layout || 'centered';
    stage.dataset.keywordStyle = typo.keywordStyle || 'underline';
    stage.dataset.enter = motion.enter || 'blur-reveal';
    stage.dataset.exit = motion.exit || 'dissolve';
    stage.dataset.cursorMode = interaction.cursorMode || 'magnetic-rift';
    stage.dataset.secondary = interaction.secondaryAction || 'none';
    stage.dataset.align = typo.align || 'center';
    stage.dataset.easing = motion.easing || 'cubic-bezier(.2,.8,.2,1)';
  }

  // ---------- Render ----------
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Only enable the break-word fallback when a single token truly exceeds the box.
  function updateOverflowFallback() {
    quoteText.classList.remove('is-overflowing');
    if (quoteText.scrollWidth > quoteText.clientWidth + 1) {
      quoteText.classList.add('is-overflowing');
    }
  }
  window.addEventListener('resize', updateOverflowFallback);

  function clearExitClasses(el) {
    const target = el || quoteText;
    Array.from(target.classList).forEach((c) => {
      if (c.indexOf('exit-') === 0) target.classList.remove(c);
    });
  }

  function renderQuote(q, animationOverride) {
    cancelAllPending();
    if (window.AudioEngine && window.AudioEngine.cancelPending) window.AudioEngine.cancelPending();
    resetPointerState();

    const theme = q.theme || {};
    const motion = theme.motion || {};
    const typo = theme.typography || {};
    const scene = theme.scene || {};
    const interaction = theme.interaction || {};
    const anim = animationOverride || motion.enter || 'blur-reveal';
    const lang = q.lang === 'ar' ? 'ar' : 'en';
    const pool = scramblePoolFor(lang);

    applyTheme(q);

    quoteText.className = 'quote-text anim-' + anim;
    quoteText.removeAttribute('style');
    clearExitClasses(quoteText);

    if (isCharAnim(anim)) {
      quoteText.innerHTML = wrapCharsInHtml(q.text, lang);
    } else {
      quoteText.innerHTML = q.text;
      wrapWords(quoteText);
    }
    quoteAuthor.textContent = q.author;
    quoteCategory.textContent = q.category;

    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    stage.setAttribute('dir', dir);
    stage.lang = lang;
    quoteText.setAttribute('dir', dir);
    quoteWrap.setAttribute('dir', dir);

    updateOverflowFallback();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateOverflowFallback);
    }
    if (window.CanvasEngine) {
      window.CanvasEngine.setScene(scene.name, theme.palette, scene.params, interaction, theme.surfaceBand);
    }

    if (reducedMotion) {
      quoteText.classList.add('revealed');
      return;
    }

    if (window.AudioEngine) later(() => window.AudioEngine.playReveal(), 350);

    if (isDecipherAnim(anim)) {
      runDecipher(q, lang, pool);
      return;
    }
    if (isTypewriterAnim(anim)) {
      runTypewriter(q, lang, pool);
      return;
    }

    const staggerMs = clamp(Number(motion.staggerMs) || 55, 0, 220);
    const words = quoteText.querySelectorAll('.word');
    words.forEach((w, i) => { w.style.transitionDelay = Math.min(i * staggerMs, 1800) + 'ms'; });
    nextFrame(() => {
      nextFrame(() => {
        quoteText.classList.add('revealed');
      });
    });
  }

  // Guarantee the final DOM is the clean quote with intact keyword spans.
  function finalizeQuote(q, anim) {
    quoteText.innerHTML = q.text;
    quoteText.classList.add('revealed');
    clearExitClasses(quoteText);
    quoteText.classList.remove('is-exiting');
    updateOverflowFallback();
  }

  function runDecipher(q, lang, pool) {
    const el = quoteText;
    const spans = Array.from(el.querySelectorAll('.char'));
    const chars = spans.map(s => s.dataset.ch || '');
    let i = 0;

    const tick = () => {
      for (let k = i; k < spans.length; k++) {
        const ch = chars[k];
        if (!ch || /\s/.test(ch) || !/\p{L}/u.test(ch)) continue;
        const sc = pool[Math.floor(Math.random() * pool.length)];
        spans[k].textContent = sc;
        spans[k].style.color = 'var(--muted)';
      }
      if (i < spans.length) {
        spans[i].textContent = chars[i];
        spans[i].style.color = '';
        i++;
      }
      if (i >= spans.length) {
        cancelAllPending();
        finalizeQuote(q, 'decipher');
      }
    };

    tick();
    // Bound total reveal time from the quote's own enter duration.
    const total = clamp(Math.round((Number(q.theme.motion.enterMs) || 1000) * 1.6), 900, 2200);
    const step = Math.max(10, Math.min(34, Math.floor(total / Math.max(1, spans.length))));
    every(tick, step);
  }

  function runTypewriter(q, lang, pool) {
    void pool;
    const el = quoteText;
    const spans = Array.from(el.querySelectorAll('.char'));
    const chars = spans.map(s => s.dataset.ch || '');
    let i = 0;

    spans.forEach(s => { s.style.opacity = '0'; });

    const tick = () => {
      if (i < spans.length) {
        spans[i].style.opacity = '1';
        spans[i].style.filter = 'none';
        i++;
      }
      if (i >= spans.length) {
        cancelAllPending();
        finalizeQuote(q, 'typewriter-pulse');
      }
    };

    const total = clamp(Math.round((Number(q.theme.motion.enterMs) || 1000) * 1.45), 800, 2000);
    const step = Math.max(8, Math.min(30, Math.floor(total / Math.max(1, spans.length))));
    every(tick, step);
  }

  function transitionTo(q) {
    if (busy) {
      // A reroll while busy cancels the in-flight transition and starts fresh.
      cancelAllPending();
      busy = false;
      rerollBtn.classList.remove('spinning');
      quoteText.classList.remove('is-exiting');
    }
    busy = true;
    rerollBtn.classList.add('spinning');
    cancelAllPending();
    if (window.AudioEngine && window.AudioEngine.cancelPending) window.AudioEngine.cancelPending();

    // Exit animation belongs to the quote currently on screen, not the incoming one.
    const outgoing = current || q;
    const oMotion = (outgoing.theme && outgoing.theme.motion) || {};
    const exitMode = oMotion.exit || 'dissolve';
    const exitMs = clamp(Number(oMotion.exitMs) || 380, 220, 600);
    clearExitClasses();
    quoteText.classList.add('exit-' + exitMode);
    quoteText.classList.add('is-exiting');
    quoteText.classList.remove('revealed');

    later(() => {
      quoteText.classList.remove('is-exiting');
      current = q;
      renderQuote(q);
      if (window.AudioEngine) window.AudioEngine.playReroll(q);
      later(() => {
        busy = false;
        rerollBtn.classList.remove('spinning');
      }, 520);
    }, exitMs);
  }

  function reroll() {
    const q = pickNext(filter);
    transitionTo(q);
  }

  function setFilter(f) {
    filter = f;
    filterBtns.forEach(b => b.classList.toggle('active', b.dataset.filter === f));
    reroll();
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  async function copyQuote() {
    if (!current) return;
    const txt = plainText(current.text) + ' ' + current.author;
    try {
      await navigator.clipboard.writeText(txt);
      showToast('Copied to clipboard');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
      showToast('Copied');
    }
  }

  function init() {
    const first = pickNext('all');
    current = first;
    renderQuote(first, first.theme.motion.enter);
    filterBtns.forEach(b => b.classList.toggle('active', b.dataset.filter === 'all'));
  }

  filterBtns.forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
  rerollBtn.addEventListener('click', reroll);
  copyBtn.addEventListener('click', copyQuote);
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn) muteBtn.addEventListener('click', () => window.AudioEngine && window.AudioEngine.toggleMuted());
  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) exportBtn.addEventListener('click', () => { if (current && window.exportCard) window.exportCard(current); });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      reroll();
    }
  });

  let touchStartX = 0, touchStartY = 0, touchT = 0;
  const wrap = document.getElementById('quote-wrap');
  wrap.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    touchStartX = t.clientX; touchStartY = t.clientY; touchT = Date.now();
  }, { passive: true });
  wrap.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    const dt = Date.now() - touchT;
    if (dt < 600 && (Math.abs(dx) > 40 || Math.abs(dy) > 40)) {
      reroll();
    } else if (dt < 300 && Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      reroll();
    }
  }, { passive: true });

  stage.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    reroll();
  });

  if (!reducedMotion) {
    stage.addEventListener('mousemove', (e) => {
      queuePointer(e.clientX, e.clientY);
      if (window.CanvasEngine) window.CanvasEngine.setPointer(e.clientX, e.clientY);
    }, { passive: true });
    stage.addEventListener('mouseleave', () => {
      resetPointerState();
      if (window.CanvasEngine) window.CanvasEngine.setPointer(-9999, -9999);
    });
  }

  // Test/audit hook: render a specific quote with a forced animation, bypassing shuffle.
  window.__qmRender = function (id, anim) {
    const q = window.QUOTES.find(x => x.id === id);
    if (!q) return false;
    cancelAllPending();
    if (window.AudioEngine && window.AudioEngine.cancelPending) window.AudioEngine.cancelPending();
    busy = false;
    rerollBtn.classList.remove('spinning');
    clearExitClasses();
    quoteText.classList.remove('is-exiting');
    current = q;
    renderQuote(q, anim || q.theme.motion.enter);
    return true;
  };
  window.__qmState = function () {
    const t = (current && current.theme) || {};
    return {
      currentId: current && current.id,
      busy,
      timers: activeTimers.size,
      rafs: activeRafs.size,
      intervals: activeIntervals.size,
      surfaceBand: t.surfaceBand,
      surfaceMode: t.surfaceMode,
      tier: root.dataset.tier,
      frame: t.frame,
      layout: t.layout,
      keywordStyle: t.typography && t.typography.keywordStyle,
      keywordWeight: t.typography && t.typography.keywordWeight,
      capsWeight: t.typography && t.typography.capsWeight,
      scene: t.scene && t.scene.name,
      enter: t.motion && t.motion.enter,
      exit: t.motion && t.motion.exit,
      easing: t.motion && t.motion.easing,
      cursorMode: t.interaction && t.interaction.cursorMode,
      secondaryAction: t.interaction && t.interaction.secondaryAction,
      audioProfile: t.audio && t.audio.profile
    };
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
