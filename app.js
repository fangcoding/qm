(function () {
  const FONT_MAP = {
    arAmiri: "'Amiri', serif",
    arCairo: "'Cairo', sans-serif",
    arTajawal: "'Tajawal', sans-serif",
    enCinzel: "'Cinzel', serif",
    enPlayfair: "'Playfair Display', serif",
    enSpace: "'Space Grotesk', sans-serif"
  };
  window.FONT_MAP = FONT_MAP;

  const stage = document.getElementById('stage');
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
  const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const LATIN_RE = /[A-Za-z\u00C0-\u024F]/;
  const LETTER_RE = /\p{L}/u;

  // Word-based reveal step (ms) per animation. Character animations opt out.
  const WORD_STAGGER = {
    'blur-reveal': 60,
    'rise-stagger': 60,
    'fade-scale': 45,
    'slide-mask': 50,
    'glow-in': 55,
    'drop-in': 55
  };

  let filter = 'all'; // all | ar | en
  let current = null;
  let busy = false;

  // ---------- Lifecycle tracking ----------
  // Every timer / RAF / interval created for a render is registered here and
  // cancelled before the next render or reroll starts. Nothing survives a reroll.
  let runToken = 0;
  let activeTimers = new Set();
  let activeRafs = new Set();
  let activeIntervals = new Set();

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
  function wrapWords(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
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
  // Spaces stay as real spaces (no NBSP) so textContent matches the source exactly.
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

  function applyTheme(q) {
    const p = q.theme.palette;
    const root = document.documentElement;
    root.style.setProperty('--bg', p.bg);
    root.style.setProperty('--surface', p.surface);
    root.style.setProperty('--accent', p.accent);
    document.body.style.backgroundColor = p.bg;
    const font = FONT_MAP[(q.theme.typography && q.theme.typography.font) || q.theme.fontStyle] || FONT_MAP.enSpace;
    document.documentElement.style.setProperty('--font-quote', font);
    quoteText.style.fontWeight = (q.theme.typography && q.theme.typography.weight) || 400;
    quoteText.style.letterSpacing = (q.theme.typography && q.theme.typography.tracking) || '0.01em';
    const mainFont = q.lang === 'ar' ? "'Cairo', sans-serif" : "'Space Grotesk', sans-serif";
    document.documentElement.style.setProperty('--font-main', mainFont);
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

  function clearExitClasses() {
    Array.from(quoteText.classList).forEach((c) => {
      if (c.indexOf('exit-') === 0) quoteText.classList.remove(c);
    });
  }

  function renderQuote(q, animationOverride) {
    cancelAllPending();
    if (window.AudioEngine && window.AudioEngine.cancelPending) window.AudioEngine.cancelPending();

    const anim = animationOverride || q.theme.textAnimation;
    const lang = q.lang === 'ar' ? 'ar' : 'en';
    const pool = scramblePoolFor(lang);

    // Reset every visual state from the previous quote.
    quoteText.className = 'quote-text anim-' + anim;
    quoteText.removeAttribute('style');
    quoteText.style.fontWeight = '';
    quoteText.style.letterSpacing = '';

    if (anim === 'typewriter-pulse' || anim === 'decipher') {
      quoteText.innerHTML = wrapCharsInHtml(q.text, lang);
    } else {
      quoteText.innerHTML = q.text;
      wrapWords(quoteText);
    }
    updateOverflowFallback();
    quoteAuthor.textContent = q.author;
    quoteCategory.textContent = q.category;

    stage.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    stage.lang = lang;
    stage.dataset.mood = (q.theme && q.theme.mood) || '';
    stage.dataset.effect = (q.theme && q.theme.canvasEffect) || '';

    applyTheme(q);
    updateOverflowFallback();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateOverflowFallback);
    }
    if (window.CanvasEngine) {
      window.CanvasEngine.setEffect(q.theme.canvasEffect, q.theme.palette, q.theme.canvasParams, q.theme.cursorMode);
    }

    if (reducedMotion) {
      quoteText.classList.add('revealed');
      return;
    }

    if (window.AudioEngine) later(() => window.AudioEngine.playReveal(), 350);

    if (anim === 'decipher') {
      runDecipher(q, lang, pool);
      return;
    }

    if (anim === 'typewriter-pulse') {
      // Typewriter: reveal chars one by one, then finalize to clean DOM.
      runTypewriter(q, lang, pool);
      return;
    }

    // Word-based reveals
    const stagger = WORD_STAGGER[anim];
    if (stagger) {
      const words = quoteText.querySelectorAll('.word');
      words.forEach((w, i) => { w.style.transitionDelay = (i * stagger) + 'ms'; });
    }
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
    if (anim === 'decipher' || anim === 'typewriter-pulse') {
      // Keep class list stable; no char spans remain.
      quoteText.classList.remove('is-exiting');
    }
  }

  function runDecipher(q, lang, pool) {
    const el = quoteText;
    const spans = Array.from(el.querySelectorAll('.char'));
    const chars = spans.map(s => s.dataset.ch || '');
    let i = 0;

    const tick = () => {
      for (let k = i; k < spans.length; k++) {
        const ch = chars[k];
        if (!ch || /\s/.test(ch) || !LETTER_RE.test(ch)) continue;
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
    // Bound total reveal time (~1.8s) regardless of quote length.
    const step = Math.max(10, Math.min(30, Math.floor(1800 / Math.max(1, spans.length))));
    every(tick, step);
  }

  function runTypewriter(q, lang, pool) {
    const el = quoteText;
    const spans = Array.from(el.querySelectorAll('.char'));
    const chars = spans.map(s => s.dataset.ch || '');
    let i = 0;

    // Start hidden, then reveal one grapheme at a time.
    spans.forEach(s => { s.style.opacity = '0'; });

    const tick = () => {
      if (i < spans.length) {
        spans[i].style.opacity = '1';
        i++;
      }
      if (i >= spans.length) {
        cancelAllPending();
        finalizeQuote(q, 'typewriter-pulse');
      }
    };

    // Bound total reveal time (~1.5s) regardless of quote length.
    const step = Math.max(8, Math.min(28, Math.floor(1500 / Math.max(1, spans.length))));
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

    // Exit animation belongs to the quote currently on screen, not the incoming one.
    const outgoing = current || q;
    const exitMode = (outgoing.theme && outgoing.theme.exitAnim) ? outgoing.theme.exitAnim : 'dissolve';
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
      }, 700);
    }, 320);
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
    renderQuote(first, first.theme.textAnimation);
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
    if (e.code === 'Space') {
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
      if (window.CanvasEngine) window.CanvasEngine.setPointer(e.clientX, e.clientY);
    });
    stage.addEventListener('mouseleave', () => {
      if (window.CanvasEngine) window.CanvasEngine.setPointer(-9999, -9999);
    });
  }

  // Test/audit hook: render a specific quote with a forced animation, bypassing shuffle.
  window.__qmRender = function (id, anim) {
    const q = window.QUOTES.find(x => x.id === id);
    if (!q) return false;
    cancelAllPending();
    busy = false;
    rerollBtn.classList.remove('spinning');
    clearExitClasses();
    quoteText.classList.remove('is-exiting');
    current = q;
    renderQuote(q, anim || q.theme.textAnimation);
    return true;
  };
  window.__qmState = function () {
    return {
      currentId: current && current.id,
      busy,
      timers: activeTimers.size,
      rafs: activeRafs.size,
      intervals: activeIntervals.size
    };
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
