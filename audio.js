// Procedural Web Audio engine (zero assets).
(function () {
  let ctx = null;
  let master = null;
  let muted = localStorage.getItem('qm_muted') === '1';
  let unlocked = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.35;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    unlocked = true;
  }

  // simple tone
  function tone(freq, dur, type, gainVal, startOffset) {
    if (!ctx || muted || !unlocked) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    const t = ctx.currentTime + (startOffset || 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gainVal || 0.15, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // noise burst for reroll whoosh
  function noise(dur, gainVal) {
    if (!ctx || muted || !unlocked) return;
    const bufSize = ctx.sampleRate * dur;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = 1200;
    const g = ctx.createGain();
    g.gain.value = gainVal || 0.08;
    src.connect(filt); filt.connect(g); g.connect(master);
    src.start();
  }

  // cues mapped to canvas effect
  const cueMap = {
    'embers':        () => { tone(220, 0.4, 'triangle', 0.12); tone(330, 0.5, 'sine', 0.08, 0.05); },
    'cosmic-dust':   () => { tone(440, 0.6, 'sine', 0.07); tone(660, 0.7, 'sine', 0.05, 0.1); },
    'aurora-pulse':  () => { tone(392, 0.5, 'sine', 0.09); tone(523, 0.6, 'sine', 0.07, 0.08); },
    'geometric-void':() => { tone(196, 0.4, 'square', 0.06); tone(294, 0.5, 'square', 0.04, 0.06); }
  };

  function playReroll(effect) {
    unlock();
    noise(0.25, 0.06);
    const cue = cueMap[effect] || cueMap['cosmic-dust'];
    setTimeout(() => { if (!muted) cue(); }, 120);
  }

  function playReveal() {
    if (muted || !unlocked) return;
    tone(880, 0.15, 'sine', 0.05);
  }

  function setMuted(v) {
    muted = v;
    localStorage.setItem('qm_muted', v ? '1' : '0');
    if (master) master.gain.value = v ? 0 : 0.35;
    updateBtn();
  }

  function toggleMuted() { setMuted(!muted); }

  function updateBtn() {
    const b = document.getElementById('mute-btn');
    if (!b) return;
    b.textContent = muted ? '🔇' : '🔊';
    b.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }

  // respect reduced motion -> default muted? Just disable cues if reduced.
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) muted = true;

  // unlock on first gesture
  function onGesture() { unlock(); window.removeEventListener('pointerdown', onGesture); window.removeEventListener('keydown', onGesture); }
  window.addEventListener('pointerdown', onGesture, { once: true });
  window.addEventListener('keydown', onGesture, { once: true });

  window.AudioEngine = { playReroll, playReveal, toggleMuted, setMuted, isMuted: () => muted };

  // init button after DOM
  document.addEventListener('DOMContentLoaded', updateBtn);
})();
