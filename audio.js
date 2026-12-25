// Procedural Web Audio engine (zero assets).
(function () {
  let ctx = null;
  let master = null;
  let muted = localStorage.getItem('qm_muted') === '1';
  let unlocked = false;
  let pendingTimers = new Set();

  function schedule(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  function cancelPending() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.clear();
  }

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
    'geometric-void':() => { tone(196, 0.4, 'square', 0.06); tone(294, 0.5, 'square', 0.04, 0.06); },
    'rain-streaks':  () => { tone(520, 0.25, 'sine', 0.06); tone(740, 0.35, 'sine', 0.04, 0.06); },
    'orbit-rings':   () => { tone(262, 0.6, 'sine', 0.08); tone(392, 0.7, 'triangle', 0.05, 0.09); tone(523, 0.8, 'sine', 0.04, 0.18); },
    'ash-drift':     () => { tone(174, 0.7, 'triangle', 0.08); tone(233, 0.8, 'sine', 0.05, 0.12); },
    'grid-pulse':    () => { tone(294, 0.18, 'square', 0.045); tone(294, 0.18, 'square', 0.035, 0.2); },
    'nebula-bloom':  () => { tone(330, 0.8, 'sine', 0.07); tone(495, 0.9, 'sine', 0.045, 0.14); tone(660, 0.7, 'triangle', 0.03, 0.28); },
    'tide-lines':    () => { tone(220, 0.7, 'sine', 0.09); tone(277, 0.8, 'sine', 0.05, 0.16); },
    'spark-rain':    () => { tone(880, 0.16, 'sine', 0.06); tone(1320, 0.22, 'sine', 0.04, 0.07); },
    'eclipse-glow':  () => { tone(196, 0.9, 'sawtooth', 0.045); tone(392, 1.0, 'sine', 0.055, 0.1); }
  };

  function hash(s){ let h=0; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))>>>0; return h; }
  function playReroll(q) {
    const effect = (q && q.theme && q.theme.canvasEffect) ? q.theme.canvasEffect : (q || 'cosmic-dust');
    unlock();
    const h = hash((q && q.id) ? q.id : String(effect));
    noise(0.2 + (h%5)*0.04, 0.05 + (h%4)*0.02);
    const cue = cueMap[effect] || cueMap['cosmic-dust'];
    const profile = (q && q.theme && q.theme.audioProfile) ? q.theme.audioProfile : 'warm-bell';
    const profileParams = {
      'warm-bell': { type:'sine', mult:1.0, tail:0.6 },
      'cold-glass': { type:'triangle', mult:1.25, tail:0.4 },
      'dark-drone': { type:'sawtooth', mult:0.5, tail:1.0 },
      'bright-chime': { type:'sine', mult:2.0, tail:0.3 },
      'breath-noise': { type:'square', mult:0.8, tail:0.5 },
      'metallic-ping': { type:'triangle', mult:1.5, tail:0.25 },
      'velvet-hum': { type:'triangle', mult:0.75, tail:0.8 },
      'glass-drop': { type:'sine', mult:1.8, tail:0.28 }
    }[profile] || { type:'sine', mult:1.0, tail:0.5 };
    const baseFreq = 180 + (h % 420);
    schedule(() => {
      if (muted) return;
      cue();
      tone(baseFreq*profileParams.mult, 0.3 + profileParams.tail*0.3, profileParams.type, 0.07, 0.0);
      tone(baseFreq*profileParams.mult*1.5, profileParams.tail, 'sine', 0.04, 0.08);
    }, 120);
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

  window.AudioEngine = { playReroll, playReveal, toggleMuted, setMuted, cancelPending, isMuted: () => muted };

  // init button after DOM
  document.addEventListener('DOMContentLoaded', updateBtn);
})();
