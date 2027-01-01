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
  const saveBtn = document.getElementById('save-btn');
  const toast = document.getElementById('toast');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const quickLayer = document.getElementById('quick-layer');
  const quickScrim = document.getElementById('quick-scrim');
  const quickPanel = document.getElementById('quick-panel');
  const quickBtn = document.getElementById('quick-btn');
  const quickClose = document.getElementById('quick-close');
  const quickMute = document.getElementById('quick-mute');
  const quickMuteIcon = document.getElementById('quick-mute-icon');
  const quickMuteLabel = document.getElementById('quick-mute-label');
  const quickSave = document.getElementById('quick-save');
  const quickSaveIcon = document.getElementById('quick-save-icon');
  const quickSaveLabel = document.getElementById('quick-save-label');
  const quickExport = document.getElementById('quick-export');
  const quickFilter = document.getElementById('quick-filter');
  const quickBookmark = document.getElementById('quick-bookmark');
  const quickAudio = document.getElementById('quick-audio');
  const quickMotion = document.getElementById('quick-motion');
  const quickRatioDims = document.getElementById('quick-ratio-dims');
  const quickExportLabel = document.getElementById('quick-export-label');
  const ratioBtns = document.querySelectorAll('.ratio-btn');
  const exportBtn = document.getElementById('export-btn');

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

  const FILTER_LABELS = { all: 'ALL', ar: 'AR', en: 'EN', saved: 'SAVED' };
  let filter = 'all'; // all | ar | en | saved
  let current = null;
  let busy = false;
  let saved = new Set();
  let quickOpen = false;

  // ---------- Export ratio (localStorage) ----------
  const EXPORT_RATIO_KEY = 'qm_export_ratio_v1';
  const RATIO_ORDER = ['4:5', '9:16', '1:1'];
  const FALLBACK_RATIOS = {
    '4:5': { w: 1080, h: 1350, label: '4:5', name: 'Post' },
    '9:16': { w: 1080, h: 1920, label: '9:16', name: 'Story' },
    '1:1': { w: 1080, h: 1080, label: '1:1', name: 'Square' }
  };
  const RATIO_ALIASES = {
    '4x5': '4:5', '4-5': '4:5', 'post': '4:5', '1080x1350': '4:5',
    'story': '9:16', '9x16': '9:16', '9-16': '9:16', '1080x1920': '9:16',
    'square': '1:1', '1x1': '1:1', '1-1': '1:1', '1080x1080': '1:1'
  };
  let exportRatio = '4:5';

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

  function markSeen(f, id) {
    const seen = loadSeen(f);
    seen.add(id);
    saveSeen(f, seen);
  }

  function poolFor(f) {
    const quotes = window.QUOTES || [];
    if (f === 'all') return quotes.slice();
    if (f === 'saved') return quotes.filter(q => saved.has(q.id));
    return quotes.filter(q => q.lang === f);
  }

  function pickNext(f) {
    const pool = poolFor(f);
    if (pool.length === 0) return null;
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

  // ---------- Bookmarks + ?q= deep links ----------
  const SAVED_KEY = 'qm_saved_v1';

  function loadSaved() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
      if (!Array.isArray(raw)) return new Set();
      const ids = new Set((window.QUOTES || []).map(q => q.id));
      return new Set(raw.filter(id => typeof id === 'string' && ids.has(id)));
    } catch (e) {
      return new Set();
    }
  }

  function saveSaved() {
    try { localStorage.setItem(SAVED_KEY, JSON.stringify([...saved])); } catch (e) {}
  }

  function quoteById(id) {
    if (!id) return null;
    return (window.QUOTES || []).find(q => q.id === id) || null;
  }

  function readDeepLinkId() {
    try { return new URLSearchParams(window.location.search).get('q'); }
    catch (e) { return null; }
  }

  function syncUrl(q) {
    if (!q) return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('q', q.id);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    } catch (e) {}
  }

  function updateFilterButtons() {
    filterBtns.forEach(b => b.classList.toggle('active', b.dataset.filter === filter));
    updateQuickPanel();
  }

  function updateSaveButton(q) {
    if (saveBtn) {
      const on = !!(q && saved.has(q.id));
      saveBtn.classList.toggle('active', on);
      saveBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      saveBtn.setAttribute('aria-label', on ? 'Remove bookmark' : 'Save quote');
      saveBtn.title = on ? 'Remove bookmark' : 'Save quote';
    }
    updateQuickPanel();
  }

  function toggleSaved() {
    if (!current) return;
    if (saved.has(current.id)) {
      saved.delete(current.id);
      showToast('Removed from saved');
      if (filter === 'saved' && saved.size === 0) {
        filter = 'all';
        updateFilterButtons();
      }
    } else {
      saved.add(current.id);
      showToast('Saved quote');
    }
    saveSaved();
    updateSaveButton(current);
  }

  // ---------- Export ratio helpers ----------
  function ratioDefs() {
    return (window.EXPORT_RATIOS && typeof window.EXPORT_RATIOS === 'object') ? window.EXPORT_RATIOS : FALLBACK_RATIOS;
  }

  function normalizeRatioValue(value) {
    if (typeof window.normalizeExportRatio === 'function') {
      try { return window.normalizeExportRatio(value); } catch (e) {}
    }
    const raw = String(value == null ? '' : value).trim().toLowerCase();
    if (RATIO_ORDER.indexOf(raw) >= 0) return raw;
    if (RATIO_ALIASES[raw]) return RATIO_ALIASES[raw];
    return '4:5';
  }

  function ratioConfigFor(key) {
    const defs = ratioDefs();
    const k = normalizeRatioValue(key);
    const d = defs[k] || FALLBACK_RATIOS[k] || FALLBACK_RATIOS['4:5'];
    return {
      key: k,
      w: Number(d.w) || 1080,
      h: Number(d.h) || 1350,
      label: d.label || k,
      name: d.name || ''
    };
  }

  function loadExportRatio() {
    try {
      const raw = localStorage.getItem(EXPORT_RATIO_KEY);
      if (raw == null) return '4:5';
      const norm = normalizeRatioValue(raw);
      if (norm !== raw) {
        try { localStorage.setItem(EXPORT_RATIO_KEY, norm); } catch (e) {}
      }
      return norm;
    } catch (e) {
      return '4:5';
    }
  }

  function saveExportRatio() {
    try { localStorage.setItem(EXPORT_RATIO_KEY, exportRatio); } catch (e) {}
  }

  function setExportRatio(value) {
    exportRatio = normalizeRatioValue(value);
    saveExportRatio();
    updateQuickPanel();
  }

  // ---------- Quick controls + keyboard shortcuts ----------
  function isMuted() {
    return !!(window.AudioEngine && typeof window.AudioEngine.isMuted === 'function' && window.AudioEngine.isMuted());
  }

  function toggleMute() {
    if (!(window.AudioEngine && typeof window.AudioEngine.toggleMuted === 'function')) return;
    window.AudioEngine.toggleMuted();
    updateQuickPanel();
    showToast(isMuted() ? 'Audio muted' : 'Audio on');
  }

  function exportCurrent() {
    if (!current || typeof window.exportCard !== 'function') return;
    window.exportCard(current, exportRatio);
  }

  function updateQuickPanel() {
    if (quickFilter) quickFilter.textContent = FILTER_LABELS[filter] || String(filter || 'all').toUpperCase();
    const isSaved = !!(current && saved.has(current.id));
    if (quickBookmark) quickBookmark.textContent = isSaved ? 'Saved' : 'Not saved';
    const muted = isMuted();
    if (quickAudio) quickAudio.textContent = muted ? 'Muted' : 'On';
    const reduced = !!(motionQuery && motionQuery.matches);
    if (quickMotion) quickMotion.textContent = reduced ? 'Reduced' : 'Full';
    if (quickMute) {
      quickMute.classList.toggle('active', muted);
      quickMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
      quickMute.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
    }
    if (quickMuteIcon) quickMuteIcon.textContent = muted ? '🔇' : '🔊';
    if (quickMuteLabel) quickMuteLabel.textContent = muted ? 'Muted' : 'Audio on';
    if (quickSave) {
      quickSave.classList.toggle('active', isSaved);
      quickSave.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
      quickSave.setAttribute('aria-label', isSaved ? 'Remove bookmark' : 'Bookmark quote');
    }
    if (quickSaveIcon) quickSaveIcon.textContent = isSaved ? '★' : '☆';
    if (quickSaveLabel) quickSaveLabel.textContent = isSaved ? 'Saved' : 'Bookmark';
    if (quickBtn) quickBtn.setAttribute('aria-expanded', quickOpen ? 'true' : 'false');
    const rd = ratioConfigFor(exportRatio);
    ratioBtns.forEach(b => {
      const active = b.dataset.ratio === exportRatio;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (quickRatioDims) quickRatioDims.textContent = rd.w + '×' + rd.h + (rd.name ? ' · ' + rd.name : '');
    if (quickExportLabel) quickExportLabel.textContent = 'Export ' + exportRatio;
    if (quickExport) {
      quickExport.setAttribute('aria-label', 'Export ' + (rd.name ? rd.name + ' ' : '') + exportRatio + ' card (' + rd.w + '×' + rd.h + ' PNG)');
    }
    if (exportBtn) {
      const label = 'Export ' + exportRatio + ' card (' + rd.w + '×' + rd.h + ' PNG)';
      exportBtn.title = label;
      exportBtn.setAttribute('aria-label', label);
    }
  }

  function openQuickPanel() {
    if (!quickLayer || quickOpen) return;
    quickOpen = true;
    quickLayer.hidden = false;
    updateQuickPanel();
    if (quickPanel && typeof quickPanel.focus === 'function') {
      try { quickPanel.focus({ preventScroll: true }); } catch (e) { quickPanel.focus(); }
    }
  }

  function closeQuickPanel() {
    if (!quickLayer || !quickOpen) return;
    quickOpen = false;
    quickLayer.hidden = true;
    if (quickBtn) {
      quickBtn.setAttribute('aria-expanded', 'false');
      try { quickBtn.focus({ preventScroll: true }); } catch (e) { quickBtn.focus(); }
    }
    updateQuickPanel();
  }

  function toggleQuickPanel() {
    if (quickOpen) closeQuickPanel();
    else openQuickPanel();
  }

  function isTypingTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    if (typeof target.closest === 'function') {
      if (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return true;
    }
    return false;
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
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  function isReducedMotion() {
    return !!(motionQuery && motionQuery.matches);
  }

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

    if (isReducedMotion()) {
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
    if (isReducedMotion()) {
      // Reduced motion: no exit/enter choreography and no pending transition
      // timers. Swap the quote immediately and leave the UI settled.
      cancelAllPending();
      busy = false;
      rerollBtn.classList.remove('spinning');
      quoteText.classList.remove('is-exiting');
      current = q;
      renderQuote(q);
      updateSaveButton(q);
      syncUrl(q);
      if (window.AudioEngine) window.AudioEngine.playReroll(q);
      return;
    }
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
      updateSaveButton(q);
      syncUrl(q);
      if (window.AudioEngine) window.AudioEngine.playReroll(q);
      later(() => {
        busy = false;
        rerollBtn.classList.remove('spinning');
      }, 520);
    }, exitMs);
  }

  function reroll() {
    const q = pickNext(filter);
    if (!q) {
      if (filter === 'saved') {
        filter = 'all';
        updateFilterButtons();
        showToast('No saved quotes — showing all');
        const fallback = pickNext('all');
        if (fallback) transitionTo(fallback);
      }
      return;
    }
    transitionTo(q);
  }

  function setFilter(f) {
    if (f === 'saved' && saved.size === 0) {
      showToast('No saved quotes yet');
      return;
    }
    filter = f;
    updateFilterButtons();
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
    saved = loadSaved();
    exportRatio = loadExportRatio();
    const linked = quoteById(readDeepLinkId());
    let first = linked;
    if (linked) {
      markSeen('all', linked.id);
      markSeen(linked.lang === 'ar' ? 'ar' : 'en', linked.id);
    } else {
      first = pickNext('all');
    }
    if (!first) return;
    current = first;
    filter = 'all';
    updateFilterButtons();
    updateSaveButton(first);
    renderQuote(first, first.theme.motion.enter);
    syncUrl(first);
  }

  filterBtns.forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
  rerollBtn.addEventListener('click', reroll);
  copyBtn.addEventListener('click', copyQuote);
  if (saveBtn) saveBtn.addEventListener('click', toggleSaved);
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn) muteBtn.addEventListener('click', toggleMute);
  if (exportBtn) exportBtn.addEventListener('click', exportCurrent);
  ratioBtns.forEach(b => b.addEventListener('click', () => setExportRatio(b.dataset.ratio)));

  if (quickBtn) quickBtn.addEventListener('click', toggleQuickPanel);
  if (quickClose) quickClose.addEventListener('click', closeQuickPanel);
  if (quickScrim) quickScrim.addEventListener('click', closeQuickPanel);
  if (quickMute) quickMute.addEventListener('click', toggleMute);
  if (quickSave) quickSave.addEventListener('click', toggleSaved);
  if (quickExport) quickExport.addEventListener('click', exportCurrent);
  function handleMotionPreferenceChange() {
    if (isReducedMotion()) resetPointerState();
    updateQuickPanel();
  }
  if (motionQuery && typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', handleMotionPreferenceChange);
  } else if (motionQuery && typeof motionQuery.addListener === 'function') {
    motionQuery.addListener(handleMotionPreferenceChange);
  }

  let composing = false;
  window.addEventListener('compositionstart', () => { composing = true; });
  window.addEventListener('compositionend', () => { composing = false; });

  window.addEventListener('keydown', (e) => {
    if (e.isComposing || composing || e.keyCode === 229 || e.key === 'Process') return;

    if (e.key === 'Escape' || e.key === 'Esc') {
      if (quickOpen) {
        e.preventDefault();
        closeQuickPanel();
      }
      return;
    }

    if (isTypingTarget(e.target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
      if (e.repeat) return;
      e.preventDefault();
      toggleQuickPanel();
      return;
    }

    if (e.code === 'Space' || e.key === ' ' || e.key === 'Space' || e.key === 'Spacebar') {
      if (e.repeat || e.shiftKey) return;
      e.preventDefault();
      reroll();
      return;
    }

    if (e.shiftKey) return;
    const lower = typeof e.key === 'string' && e.key.length === 1 ? e.key.toLowerCase() : '';
    const code = e.code || '';

    if (lower === 'm' || code === 'KeyM') {
      if (e.repeat) return;
      e.preventDefault();
      toggleMute();
      return;
    }

    if (lower === 's' || code === 'KeyS') {
      if (e.repeat) return;
      e.preventDefault();
      exportCurrent();
      return;
    }

    if (lower === 'f' || code === 'KeyF') {
      if (e.repeat) return;
      e.preventDefault();
      toggleSaved();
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

  stage.addEventListener('mousemove', (e) => {
    if (isReducedMotion()) return;
    queuePointer(e.clientX, e.clientY);
    if (window.CanvasEngine) window.CanvasEngine.setPointer(e.clientX, e.clientY);
  }, { passive: true });
  stage.addEventListener('mouseleave', () => {
    resetPointerState();
    if (window.CanvasEngine) window.CanvasEngine.setPointer(-9999, -9999);
  });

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
    updateSaveButton(q);
    renderQuote(q, anim || q.theme.motion.enter);
    return true;
  };
  window.__qmState = function () {
    const t = (current && current.theme) || {};
    const rd = ratioConfigFor(exportRatio);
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
      audioProfile: t.audio && t.audio.profile,
      filter,
      saved: Array.from(saved),
      savedCount: saved.size,
      isSaved: !!(current && saved.has(current.id)),
      muted: isMuted(),
      reducedMotion: !!(motionQuery && motionQuery.matches),
      quickOpen,
      urlQ: readDeepLinkId(),
      exportRatio,
      exportDims: rd.w + '×' + rd.h,
      exportRatioName: rd.name
    };
  };

  window.addEventListener('popstate', () => {
    const want = readDeepLinkId();
    const q = quoteById(want);
    if (!q) {
      // Unknown / missing ?q= on history navigation: keep the current valid
      // quote and normalize the URL back to its canonical ID.
      if (current && want !== current.id) syncUrl(current);
      return;
    }
    if (current && current.id === q.id) return;
    transitionTo(q);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
