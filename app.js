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

  let filter = 'all'; // all | ar | en
  let current = null;
  let busy = false;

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
      // reset
      seen.clear();
      saveSeen(f, seen);
      available = pool.slice();
    }
    const choice = available[Math.floor(Math.random() * available.length)];
    seen.add(choice.id);
    saveSeen(f, seen);
    return choice;
  }

  // ---------- Kinetic reveal helpers ----------
  function wrapWords(root) {
    // Wrap each whitespace-separated word in text nodes with <span class="word">,
    // preserving element nodes (e.g. <span class="keyword">) intact.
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

  function wrapCharsInHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        const text = node.textContent;
        let segments = [text];
        try {
          if (typeof Intl !== 'undefined' && Intl.Segmenter) {
            const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
            segments = [...seg.segment(text)].map(s => s.segment);
          } else {
            segments = [...text];
          }
        } catch (e) { segments = [...text]; }
        for (const ch of segments) {
          const sp = document.createElement('span');
          sp.className = 'char';
          sp.dataset.ch = ch;
          sp.textContent = ch === ' ' ? '\u00A0' : ch;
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

  // Extract plain text (strip tags) for char-based animations
  function plainText(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent;
  }

  function applyTheme(q) {
    const p = q.theme.palette;
    const root = document.documentElement;
    root.style.setProperty('--bg', p.bg);
    root.style.setProperty('--surface', p.surface);
    root.style.setProperty('--accent', p.accent);
    document.body.style.backgroundColor = p.bg;
    // font
    const font = FONT_MAP[(q.theme.typography && q.theme.typography.font) || q.theme.fontStyle] || FONT_MAP.enSpace;
    document.documentElement.style.setProperty('--font-quote', font);
    quoteText.style.fontWeight = (q.theme.typography && q.theme.typography.weight) || 400;
    quoteText.style.letterSpacing = (q.theme.typography && q.theme.typography.tracking) || '0.01em';
    // main font based on lang
    const mainFont = q.lang === 'ar' ? "'Cairo', sans-serif" : "'Space Grotesk', sans-serif";
    document.documentElement.style.setProperty('--font-main', mainFont);
  }

  let decipherTimer = null;

  function renderQuote(q, animationOverride) {
    if (decipherTimer) { clearInterval(decipherTimer); decipherTimer = null; }
    const anim = animationOverride || q.theme.textAnimation;
    quoteText.className = 'quote-text anim-' + anim;
    // build content
    if (anim === 'typewriter-pulse' || anim === 'decipher') {
      // char spans from plain text (lose keyword emphasis? keep keywords via html? We'll do hybrid: use html words but char-wrap inside)
      // Simpler: for decipher/typewriter, wrap chars of plain text; keywords not separately colored. Acceptable.
      // But to keep emphasis, we'd need complex. We'll keep keyword spans by using html and char-wrapping text nodes only is complex; fallback to word spans for these too but apply char class? 
      // Use html as-is with word spans for non-char anims; for char anims, convert to char spans of plain text (no keyword color). 
      quoteText.innerHTML = wrapCharsInHtml(q.text);
    } else {
      quoteText.innerHTML = q.text;
      wrapWords(quoteText);
    }
    quoteAuthor.textContent = q.author;
    quoteCategory.textContent = q.category;

    // RTL/LTR
    stage.setAttribute('dir', q.lang === 'ar' ? 'rtl' : 'ltr');
    stage.lang = q.lang === 'ar' ? 'ar' : 'en';

    applyTheme(q);
    window.CanvasEngine.setEffect(q.theme.canvasEffect, q.theme.palette);

    // reveal
    if (window.AudioEngine) setTimeout(() => window.AudioEngine.playReveal(), 350);
    if (anim === 'decipher') {
      runDecipher(q.text);
    } else {
      // trigger revealed after reflow
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          quoteText.classList.add('revealed');
        });
      });
      // stagger delays
      if (anim === 'rise-stagger' || anim === 'blur-reveal') {
        const words = quoteText.querySelectorAll('.word');
        words.forEach((w, i) => {
          w.style.transitionDelay = (i * 60) + 'ms';
        });
      }
    }
  }

  function runDecipher(originalHtml) {
    const el = quoteText;
    const spans = Array.from(el.querySelectorAll('.char'));
    const isAr = /[\u0600-\u06FF]/.test(originalHtml);
    const scrambleSet = isAr
      ? 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'
      : 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    let i = 0;
    if (decipherTimer) clearInterval(decipherTimer);
    decipherTimer = setInterval(() => {
      // scramble unrevealed
      for (let k = i; k < spans.length; k++) {
        const sc = scrambleSet[Math.floor(Math.random() * scrambleSet.length)];
        spans[k].textContent = sc === ' ' ? '\u00A0' : sc;
        spans[k].style.color = 'var(--muted)';
      }
      // reveal next
      if (i < spans.length) {
        spans[i].textContent = spans[i].dataset.ch === ' ' ? '\u00A0' : spans[i].dataset.ch;
        spans[i].style.color = '';
        i++;
      }
      if (i >= spans.length) {
        clearInterval(decipherTimer);
        decipherTimer = null;
        el.classList.add('revealed');
      }
    }, 30);
  }

  function transitionTo(q) {
    if (busy) return;
    busy = true;
    rerollBtn.classList.add('spinning');
    // exit identity per quote
    const exitMode = (q.theme && q.theme.exitAnim) ? q.theme.exitAnim : 'dissolve';
    quoteText.classList.add('exit-' + exitMode);
    // exit
    quoteText.classList.add('is-exiting');
    quoteText.classList.remove('revealed');
    setTimeout(() => {
      quoteText.classList.remove('is-exiting');
      current = q;
      renderQuote(q);
      if (window.AudioEngine) window.AudioEngine.playReroll(q);
      setTimeout(() => {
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
    // reset? keep seen for that filter. Just reroll.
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
      // fallback
      const ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
      showToast('Copied');
    }
  }

  // init
  function init() {
    // default filter all
    const first = pickNext('all');
    current = first;
    renderQuote(first, first.theme.textAnimation);
    // ensure active filter button
    filterBtns.forEach(b => b.classList.toggle('active', b.dataset.filter === 'all'));
  }

  // events
  filterBtns.forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
  rerollBtn.addEventListener('click', reroll);
  copyBtn.addEventListener('click', copyQuote);
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn) muteBtn.addEventListener('click', () => window.AudioEngine && window.AudioEngine.toggleMuted());
  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) exportBtn.addEventListener('click', () => { if (current && window.exportCard) window.exportCard(current); });

  // keyboard
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      reroll();
    }
  });

  // swipe / tap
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

  // tap anywhere on stage (not controls) rerolls
  stage.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    reroll();
  });

  // cursor-proximity reactivity
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    stage.addEventListener('mousemove', (e) => {
      if (window.CanvasEngine) window.CanvasEngine.setPointer(e.clientX, e.clientY);
    });
    stage.addEventListener('mouseleave', () => {
      if (window.CanvasEngine) window.CanvasEngine.setPointer(-9999, -9999);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
