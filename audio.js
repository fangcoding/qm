// Quote Me v9.2 procedural audio engine (zero assets).
// Every quote carries its own theme.audio: { profile, pitchHz, filterCutoff, decayMs, texture }.
// 48 quote profiles resolve to distinct timbre recipes; no shared cue map.
(function () {
  'use strict';

  let ctx = null;
  let master = null;
  let muted = localStorage.getItem('qm_muted') === '1';
  let gestureSeen = false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) muted = true;

  const pendingTimers = new Set();
  const activeVoices = new Set();
  let currentAudio = null;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function schedule(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  // ---------- 48 per-quote timbre recipes ----------
  // partials: [ratio, gain, offsetSec]; body: gain; attack: sec; noise: 0..1; filter: biquad type
  const RECIPES = {
    'warm-bell':      { partials: [[1, 0.11, 0], [2.01, 0.055, 0.02], [2.76, 0.026, 0.05]], dur: 1.0, attack: 0.03, noise: 0.02, filter: 'lowpass' },
    'glass-drop':     { partials: [[1, 0.09, 0], [2.4, 0.05, 0.015], [3.9, 0.022, 0.03]], dur: 0.75, attack: 0.008, noise: 0.04, filter: 'highpass' },
    'bright-chime':   { partials: [[1, 0.085, 0], [2.0, 0.045, 0.01], [4.0, 0.018, 0.02], [6.0, 0.008, 0.03]], dur: 0.6, attack: 0.005, noise: 0, filter: 'bandpass' },
    'iron-toll':      { partials: [[1, 0.1, 0], [1.48, 0.06, 0], [2.02, 0.04, 0.01], [3.17, 0.02, 0.02]], dur: 1.05, attack: 0.02, noise: 0.05, filter: 'lowpass' },
    'velvet-hum':     { partials: [[1, 0.08, 0], [1.5, 0.035, 0.04], [2.0, 0.02, 0.09]], dur: 1.0, attack: 0.18, noise: 0.02, filter: 'lowpass' },
    'dark-drone':     { partials: [[0.5, 0.075, 0], [1, 0.06, 0.02], [1.5, 0.028, 0.08]], dur: 1.3, attack: 0.22, noise: 0.04, filter: 'lowpass' },
    'silk-swell':     { partials: [[1, 0.07, 0], [1.25, 0.04, 0.05], [1.5, 0.025, 0.11]], dur: 1.05, attack: 0.16, noise: 0.01, filter: 'lowpass' },
    'stone-grind':    { partials: [[1, 0.065, 0], [1.01, 0.05, 0], [0.5, 0.04, 0.02]], dur: 1.0, attack: 0.06, noise: 0.12, filter: 'lowpass' },
    'wood-knock':     { partials: [[1, 0.1, 0], [2.3, 0.03, 0], [0.5, 0.045, 0.01]], dur: 0.55, attack: 0.004, noise: 0.06, filter: 'bandpass' },
    'paper-rustle':   { partials: [[1, 0.035, 0], [1.5, 0.02, 0.03]], dur: 0.6, attack: 0.04, noise: 0.18, filter: 'highpass' },
    'reed-breath':    { partials: [[1, 0.055, 0], [1.2, 0.03, 0.05]], dur: 0.95, attack: 0.12, noise: 0.1, filter: 'bandpass' },
    'neon-pulse':     { partials: [[1, 0.06, 0], [1.5, 0.035, 0.02], [2, 0.02, 0.04]], dur: 0.5, attack: 0.004, noise: 0.02, filter: 'lowpass' },
    'metallic-ping':  { partials: [[1, 0.075, 0], [2.76, 0.035, 0], [5.4, 0.015, 0.01]], dur: 0.65, attack: 0.003, noise: 0.03, filter: 'bandpass' },
    'breath-noise':   { partials: [[1, 0.03, 0]], dur: 0.85, attack: 0.14, noise: 0.22, filter: 'bandpass' },
    'crystal-spark':  { partials: [[1, 0.07, 0], [2.5, 0.035, 0.01], [4.1, 0.02, 0.02], [5.9, 0.01, 0.035]], dur: 0.62, attack: 0.004, noise: 0.02, filter: 'highpass' },
    'cold-glass':     { partials: [[1, 0.08, 0], [2.0, 0.038, 0.02], [3.01, 0.02, 0.04]], dur: 0.78, attack: 0.012, noise: 0.03, filter: 'bandpass' },
    'amber-bell':     { partials: [[1, 0.1, 0], [1.98, 0.048, 0.018], [2.94, 0.024, 0.045], [4.2, 0.01, 0.07]], dur: 0.88, attack: 0.016, noise: 0.015, filter: 'lowpass' },
    'frost-drop':     { partials: [[1, 0.082, 0], [2.62, 0.042, 0.012], [4.35, 0.019, 0.028]], dur: 0.68, attack: 0.006, noise: 0.05, filter: 'highpass' },
    'solar-chime':    { partials: [[1, 0.09, 0], [2.05, 0.05, 0.008], [3.2, 0.025, 0.017], [4.8, 0.014, 0.026], [5.7, 0.007, 0.04]], dur: 0.82, attack: 0.004, noise: 0.01, filter: 'bandpass' },
    'anvil-toll':     { partials: [[0.8, 0.095, 0], [1.32, 0.058, 0.005], [1.94, 0.038, 0.013], [2.77, 0.021, 0.024], [3.6, 0.012, 0.034]], dur: 1.18, attack: 0.01, noise: 0.07, filter: 'lowpass' },
    'velvet-glow':    { partials: [[1, 0.075, 0], [1.33, 0.04, 0.05], [1.75, 0.024, 0.1], [2.25, 0.014, 0.16]], dur: 1.12, attack: 0.2, noise: 0.018, filter: 'lowpass' },
    'night-drone':    { partials: [[0.42, 0.07, 0], [0.84, 0.058, 0.03], [1.26, 0.03, 0.09], [1.68, 0.018, 0.14]], dur: 1.42, attack: 0.26, noise: 0.035, filter: 'lowpass' },
    'silk-rise':      { partials: [[1, 0.068, 0], [1.19, 0.042, 0.045], [1.62, 0.028, 0.1], [2.02, 0.016, 0.15]], dur: 1.08, attack: 0.18, noise: 0.012, filter: 'lowpass' },
    'granite-rub':    { partials: [[1, 0.06, 0], [1.02, 0.048, 0.004], [0.61, 0.042, 0.018], [2.4, 0.016, 0.03]], dur: 0.94, attack: 0.055, noise: 0.155, filter: 'lowpass' },
    'oak-tap':        { partials: [[1, 0.095, 0], [2.14, 0.036, 0.002], [0.52, 0.042, 0.008], [3.3, 0.015, 0.014]], dur: 0.58, attack: 0.004, noise: 0.075, filter: 'bandpass' },
    'leaf-rustle':    { partials: [[1, 0.042, 0], [1.42, 0.024, 0.025], [2.17, 0.012, 0.05]], dur: 0.72, attack: 0.035, noise: 0.2, filter: 'highpass' },
    'hollow-reed':    { partials: [[1, 0.058, 0], [1.16, 0.032, 0.06], [2.32, 0.019, 0.12]], dur: 1.02, attack: 0.11, noise: 0.115, filter: 'bandpass' },
    'pulse-tube':     { partials: [[1, 0.064, 0], [1.52, 0.036, 0.018], [2.04, 0.024, 0.035], [3.08, 0.012, 0.052]], dur: 0.74, attack: 0.006, noise: 0.025, filter: 'lowpass' },
    'silver-ping':    { partials: [[1, 0.08, 0], [2.89, 0.04, 0.004], [4.64, 0.02, 0.011], [6.2, 0.009, 0.022]], dur: 0.66, attack: 0.003, noise: 0.022, filter: 'bandpass' },
    'hush-breath':    { partials: [[1, 0.028, 0], [1.5, 0.014, 0.05], [2.0, 0.007, 0.09]], dur: 0.96, attack: 0.16, noise: 0.24, filter: 'bandpass' },
    'spark-crystal':  { partials: [[1, 0.068, 0], [2.37, 0.034, 0.008], [3.84, 0.02, 0.017], [5.16, 0.012, 0.027], [6.6, 0.006, 0.036]], dur: 0.64, attack: 0.003, noise: 0.018, filter: 'highpass' },
    'ice-glass':      { partials: [[1, 0.078, 0], [1.86, 0.04, 0.015], [2.92, 0.022, 0.032], [4.1, 0.012, 0.048]], dur: 0.84, attack: 0.01, noise: 0.035, filter: 'highpass' },
    'clay-drum':      { partials: [[0.72, 0.092, 0], [1.44, 0.034, 0.006], [2.16, 0.016, 0.016], [0.36, 0.028, 0.02]], dur: 0.7, attack: 0.008, noise: 0.065, filter: 'lowpass' },
    'brass-hum':      { partials: [[1, 0.062, 0], [1.26, 0.038, 0.035], [1.89, 0.025, 0.08], [2.52, 0.014, 0.12]], dur: 1.16, attack: 0.14, noise: 0.03, filter: 'bandpass' },
    'reed-flute':     { partials: [[1, 0.06, 0], [2.0, 0.028, 0.04], [3.0, 0.013, 0.085], [4.02, 0.006, 0.13]], dur: 1.06, attack: 0.1, noise: 0.08, filter: 'bandpass' },
    'paper-fold':     { partials: [[1, 0.038, 0], [1.61, 0.022, 0.022], [2.43, 0.011, 0.047]], dur: 0.62, attack: 0.028, noise: 0.16, filter: 'highpass' },
    'neon-hum':       { partials: [[1, 0.055, 0], [1.49, 0.032, 0.024], [2.02, 0.018, 0.048], [2.98, 0.009, 0.072]], dur: 0.92, attack: 0.02, noise: 0.028, filter: 'lowpass' },
    'iron-scrape':    { partials: [[1, 0.062, 0], [1.04, 0.044, 0.007], [1.9, 0.024, 0.022], [2.76, 0.014, 0.04]], dur: 0.86, attack: 0.018, noise: 0.14, filter: 'bandpass' },
    'glass-shard':    { partials: [[1, 0.074, 0], [2.55, 0.038, 0.006], [3.75, 0.02, 0.014], [5.05, 0.011, 0.024], [6.4, 0.005, 0.034]], dur: 0.79, attack: 0.003, noise: 0.045, filter: 'highpass' },
    'crystal-mist':   { partials: [[1, 0.066, 0], [2.08, 0.035, 0.02], [3.46, 0.02, 0.045], [4.9, 0.009, 0.075]], dur: 1.1, attack: 0.07, noise: 0.06, filter: 'highpass' },
    'bronze-ring':    { partials: [[1, 0.088, 0], [1.58, 0.052, 0.004], [2.41, 0.03, 0.012], [3.36, 0.016, 0.024], [4.5, 0.008, 0.036]], dur: 1.14, attack: 0.012, noise: 0.042, filter: 'bandpass' },
    'marble-hum':     { partials: [[1, 0.058, 0], [1.5, 0.03, 0.06], [2.17, 0.018, 0.12], [2.9, 0.009, 0.18]], dur: 1.22, attack: 0.17, noise: 0.026, filter: 'lowpass' },
    'sand-shift':     { partials: [[1, 0.04, 0], [1.37, 0.024, 0.03], [2.06, 0.013, 0.065]], dur: 0.9, attack: 0.07, noise: 0.19, filter: 'bandpass' },
    'wire-pluck':     { partials: [[1, 0.086, 0], [2.02, 0.036, 0.006], [3.07, 0.019, 0.015], [4.15, 0.009, 0.026]], dur: 0.6, attack: 0.004, noise: 0.03, filter: 'bandpass' },
    'wood-chime':     { partials: [[1, 0.08, 0], [2.42, 0.038, 0.01], [3.62, 0.02, 0.022], [5.1, 0.009, 0.036]], dur: 0.72, attack: 0.006, noise: 0.035, filter: 'lowpass' },
    'air-kiss':       { partials: [[1, 0.034, 0], [2.0, 0.016, 0.055], [3.0, 0.008, 0.1]], dur: 0.8, attack: 0.09, noise: 0.21, filter: 'highpass' },
    'stone-click':    { partials: [[1, 0.088, 0], [1.27, 0.04, 0.003], [2.7, 0.02, 0.009], [0.63, 0.03, 0.015]], dur: 0.57, attack: 0.002, noise: 0.085, filter: 'bandpass' },
    'tide-hum':       { partials: [[0.66, 0.068, 0], [0.99, 0.05, 0.03], [1.32, 0.028, 0.075], [1.98, 0.015, 0.13]], dur: 1.34, attack: 0.21, noise: 0.07, filter: 'lowpass' }
  };

  function resolveAudio(q) {
    const a = q && q.theme && q.theme.audio;
    if (a && a.profile) return a;
    if (currentAudio) return currentAudio;
    return { profile: 'warm-bell', pitchHz: 220, filterCutoff: 1400, decayMs: 820, texture: 'triangle' };
  }

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.34;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; master = null; }
    return ctx;
  }

  // Strict gesture gate: audio context is only created/resumed after a real gesture.
  function unlock() {
    if (!gestureSeen) return null;
    const c = ensure();
    if (!c) return null;
    if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
    return c;
  }

  function onGesture() {
    gestureSeen = true;
    unlock();
    window.removeEventListener('pointerdown', onGesture);
    window.removeEventListener('keydown', onGesture);
    window.removeEventListener('touchstart', onGesture);
  }
  window.addEventListener('pointerdown', onGesture, { once: true });
  window.addEventListener('keydown', onGesture, { once: true });
  window.addEventListener('touchstart', onGesture, { once: true, passive: true });

  function track(voice) {
    activeVoices.add(voice);
    return voice;
  }

  function release(voice) {
    activeVoices.delete(voice);
    try { voice.stop(); } catch (e) {}
    try { voice.disconnect(); } catch (e) {}
  }

  function stopActiveVoices() {
    for (const v of activeVoices) {
      try { v.stop(); } catch (e) {}
      try { v.disconnect(); } catch (e) {}
    }
    activeVoices.clear();
  }

  function cancelPending() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.clear();
    stopActiveVoices();
  }

  function oscType(texture, fallback) {
    if (texture === 'bell' || texture === 'glass' || texture === 'air') return 'sine';
    if (texture === 'pluck') return 'triangle';
    if (texture === 'triangle' || texture === 'sawtooth' || texture === 'square' || texture === 'sine') return texture;
    return fallback || 'sine';
  }

  // One filtered tone voice. Every voice stops itself and leaves the active set.
  function tone(freq, dur, type, gainVal, startOffset, cutoff, filterType, detune) {
    if (!ctx || !master || muted || !gestureSeen) return null;
    const t = ctx.currentTime + (startOffset || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = type || 'sine';
    o.frequency.value = Math.max(24, freq);
    if (detune) o.detune.value = detune;
    f.type = filterType || 'lowpass';
    f.frequency.value = clamp(cutoff || 1600, 80, 12000);
    f.Q.value = filterType === 'bandpass' ? 1.4 : 0.7;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainVal || 0.08), t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.08, dur));
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.06);
    o.onended = () => {
      activeVoices.delete(o);
      try { o.disconnect(); } catch (e) {}
      try { f.disconnect(); } catch (e) {}
      try { g.disconnect(); } catch (e) {}
    };
    return track(o);
  }

  // Short filtered noise burst (used for air textures and reroll whoosh).
  function noiseBurst(dur, gainVal, cutoff, startOffset, filterType) {
    if (!ctx || !master || muted || !gestureSeen) return null;
    const rate = ctx.sampleRate;
    const frames = Math.max(1, Math.floor(rate * dur));
    const buf = ctx.createBuffer(1, frames, rate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < frames; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28; // softened pink-ish grain
      data[i] = last * (1 - i / frames);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = filterType || 'bandpass';
    f.frequency.value = clamp(cutoff || 1600, 100, 9000);
    f.Q.value = 0.9;
    const g = ctx.createGain();
    const t = ctx.currentTime + (startOffset || 0);
    g.gain.setValueAtTime(Math.max(0.0002, gainVal || 0.05), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.04);
    src.onended = () => {
      activeVoices.delete(src);
      try { src.disconnect(); } catch (e) {}
      try { f.disconnect(); } catch (e) {}
      try { g.disconnect(); } catch (e) {}
    };
    return track(src);
  }

  // Render one quote's audio identity at a given energy level.
  function voiceQuote(a, energy) {
    if (!ctx || muted || !gestureSeen) return;
    const recipe = RECIPES[a.profile] || RECIPES['warm-bell'];
    const pitch = clamp(Number(a.pitchHz) || 220, 55, 1200);
    const cutoff = clamp(Number(a.filterCutoff) || 1600, 120, 8000);
    const decay = clamp(Number(a.decayMs) || 700, 180, 1600) / 1000;
    const baseType = oscType(a.texture, 'sine');
    const dur = decay * recipe.dur;
    const level = energy === 'reroll' ? 0.15 : 0.11;

    for (let i = 0; i < recipe.partials.length; i++) {
      const p = recipe.partials[i];
      const type = i === 0 ? baseType : 'sine';
      const gain = p[1] * (level / 0.11);
      tone(pitch * p[0], dur, type, gain, p[2] || 0, cutoff, recipe.filter, i === 0 ? 0 : (i % 2 ? 3 : -3));
    }
    if (recipe.noise > 0) {
      noiseBurst(Math.min(0.55, dur * 0.6), recipe.noise * (energy === 'reroll' ? 0.42 : 0.32), cutoff * 0.85, 0, a.texture === 'air' ? 'bandpass' : recipe.filter);
    }
  }

  function playReroll(q) {
    currentAudio = q ? resolveAudio(q) : resolveAudio(null);
    const c = unlock();
    if (!c || muted) return;
    schedule(() => {
      if (muted || !ctx) return;
      // Soft transition whoosh shaped by the incoming quote's filter cutoff.
      const a = currentAudio;
      const whoosh = clamp((Number(a.decayMs) || 700) / 1000, 0.22, 0.5);
      noiseBurst(whoosh, 0.045, clamp(Number(a.filterCutoff) || 1600, 300, 6000), 0, 'bandpass');
      voiceQuote(a, 'reroll');
    }, 90);
  }

  function playReveal(q) {
    const a = resolveAudio(q || null);
    currentAudio = a;
    if (muted || !gestureSeen) return;
    const c = unlock();
    if (!c) return;
    schedule(() => {
      if (muted || !ctx) return;
      voiceQuote(a, 'reveal');
    }, 60);
  }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem('qm_muted', muted ? '1' : '0'); } catch (e) {}
    if (master) master.gain.value = muted ? 0 : 0.34;
    if (muted) cancelPending();
    updateBtn();
  }

  function toggleMuted() { setMuted(!muted); }

  function updateBtn() {
    const b = document.getElementById('mute-btn');
    if (!b) return;
    b.textContent = muted ? '🔇' : '🔊';
    b.setAttribute('aria-pressed', muted ? 'true' : 'false');
    b.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
  }

  function getState() {
    return {
      muted,
      unlocked: gestureSeen,
      contextState: ctx ? ctx.state : 'none',
      pending: pendingTimers.size,
      activeVoices: activeVoices.size,
      profile: currentAudio ? currentAudio.profile : null,
      texture: currentAudio ? currentAudio.texture : null
    };
  }

  window.AudioEngine = {
    playReroll,
    playReveal,
    toggleMuted,
    setMuted,
    cancelPending,
    isMuted: () => muted,
    getState,
    profiles: Object.keys(RECIPES)
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', updateBtn);
  else updateBtn();
})();
