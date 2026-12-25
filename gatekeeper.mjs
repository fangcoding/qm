#!/usr/bin/env node
// Quote Gatekeeper — enforced contract for every quote in Quote Me.
// Run: node gatekeeper.mjs
// Exits non-zero if any hard gate fails. Use before adding or editing quotes.
import fs from 'node:fs';
import vm from 'node:vm';

const ROOT = new URL('.', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, ROOT), 'utf8');

const quotesSrc = read('quotes.js');
const effectsSrc = read('effects.js');
const audioSrc = read('audio.js');
const stylesSrc = read('styles.css');
const htmlSrc = read('index.html');

// ---------- Load dataset ----------
const sandbox = { window: {} };
vm.runInNewContext(quotesSrc, sandbox);
const QUOTES = sandbox.window.QUOTES || [];

const failures = [];
const advisories = [];
const fail = (gate, detail) => failures.push({ gate, detail });
const advise = (gate, detail) => advisories.push({ gate, detail });

// ---------- 1. Meaning & numbering sync ----------
const CLICHE_PATTERNS = [
  /^(live laugh love|just do it|be the change|everything happens for a reason|follow your dreams)$/i,
  /\bnot\b[^.;]{0,70}\bbut\b/i
];
const WAR_BOAST = /\b(conquer|vanquish|slay (?:my|the) enemies|crush (?:them|my foes)|triumph over (?:all|every)|undefeated|unconquerable)\b/i;

if (QUOTES.length !== 48) fail('structure', `expected 48 quotes, got ${QUOTES.length}`);
const ar = QUOTES.filter((q) => q.lang === 'ar');
const en = QUOTES.filter((q) => q.lang === 'en');
if (ar.length !== 24) fail('structure', `expected 24 ar, got ${ar.length}`);
if (en.length !== 24) fail('structure', `expected 24 en, got ${en.length}`);

const seenIds = new Set();
for (let i = 0; i < QUOTES.length; i++) {
  const q = QUOTES[i];
  const expectedId = (i < 24 ? 'ar-' : 'en-') + String((i % 24) + 1).padStart(2, '0');
  if (q.id !== expectedId) fail('numbering', `index ${i}: id ${q.id} should be ${expectedId}`);
  if (q.lang !== (i < 24 ? 'ar' : 'en')) fail('numbering', `${q.id}: lang ${q.lang} out of order`);
  if (seenIds.has(q.id)) fail('numbering', `duplicate id ${q.id}`);
  seenIds.add(q.id);
  const plain = String(q.text || '').replace(/<[^>]*>/g, '');
  if (!plain.trim()) fail('meaning', `${q.id}: empty quote`);
  if (!q.author || !q.category) fail('meaning', `${q.id}: missing author/category`);
  const why = (q.theme && q.theme.rationale) || '';
  if (why.length < 40) fail('meaning', `${q.id}: rationale must state the literal scene hook (>=40 chars)`);
  if (WAR_BOAST.test(plain)) fail('meaning', `${q.id}: narrow war-boast language flagged for review`);
  for (const re of CLICHE_PATTERNS) {
    if (re.test(plain.trim())) advise('meaning', `${q.id}: review phrasing against the cliché / "not X, but Y" rule`);
  }
}

// ---------- 2. Keyword contract ----------
function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(a, b) {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const minContrast = { inkBg: 99, inkSurface: 99, kwBg: 99, accentBg: 99 };
for (const q of QUOTES) {
  const spans = (q.text.match(/<span class="keyword">/g) || []).length;
  const closes = (q.text.match(/<\/span>/g) || []).length;
  if (spans !== 1 || closes !== 1) fail('keyword', `${q.id}: need exactly one <span class="keyword"> (got ${spans})`);
  const m = q.text.match(/<span class="keyword">([\s\S]*?)<\/span>/);
  if (!m || !m[1].trim()) fail('keyword', `${q.id}: keyword span empty`);
  else {
    const kwText = m[1];
    if (/[<>]/.test(kwText)) fail('keyword', `${q.id}: nested markup inside keyword`);
    if (q.lang === 'ar' && !/[\u0600-\u06FF]/.test(kwText)) fail('keyword', `${q.id}: Arabic quote keyword has no Arabic letters`);
    if (q.lang === 'en' && !/[A-Za-z]/.test(kwText)) fail('keyword', `${q.id}: English quote keyword has no Latin letters`);
  }
  const p = q.theme && q.theme.palette;
  if (!p) { fail('keyword', `${q.id}: missing palette`); continue; }
  for (const k of ['bg', 'surface', 'ink', 'keyword', 'accent', 'border']) {
    if (!/^#[0-9a-fA-F]{6}$/.test(p[k] || '')) fail('keyword', `${q.id}: palette.${k} invalid`);
  }
  if (p.bg && p.ink) {
    const c1 = contrast(p.ink, p.bg), c2 = contrast(p.ink, p.surface), c3 = contrast(p.keyword, p.bg), c4 = contrast(p.accent, p.bg);
    minContrast.inkBg = Math.min(minContrast.inkBg, c1);
    minContrast.inkSurface = Math.min(minContrast.inkSurface, c2);
    minContrast.kwBg = Math.min(minContrast.kwBg, c3);
    minContrast.accentBg = Math.min(minContrast.accentBg, c4);
    if (c1 < 4.5) fail('keyword', `${q.id}: ink/bg contrast ${c1.toFixed(2)} < 4.5`);
    if (c2 < 4.5) fail('keyword', `${q.id}: ink/surface contrast ${c2.toFixed(2)} < 4.5`);
    if (c3 < 3.0) fail('keyword', `${q.id}: keyword/bg contrast ${c3.toFixed(2)} < 3.0`);
    if (c4 < 3.0) fail('keyword', `${q.id}: accent/bg contrast ${c4.toFixed(2)} < 3.0`);
  }
  // Inner .word clip: gradient and split keyword paint must reach inner word spans.
  const kwStyle = q.theme && q.theme.typography && q.theme.typography.keywordStyle;
  if (kwStyle === 'gradient' || kwStyle === 'split') {
    const rule = new RegExp(`\\.stage\\[data-keyword-style="${kwStyle}"\\] \\.quote-text \\.keyword \\.word`);
    if (!rule.test(stylesSrc)) fail('keyword', `${q.id}: ${kwStyle} inner .word clip rule missing in styles.css`);
  }
}

// ---------- 3. Exclusivity: no adjacent or cross-language repeats ----------
const REQUIRED = [
  ['surfaceBand', (q) => q.theme.surfaceBand],
  ['scene', (q) => q.theme.scene && q.theme.scene.name],
  ['enter', (q) => q.theme.motion && q.theme.motion.enter],
  ['exit', (q) => q.theme.motion && q.theme.motion.exit],
  ['cursorMode', (q) => q.theme.interaction && q.theme.interaction.cursorMode],
  ['audio.profile', (q) => q.theme.audio && q.theme.audio.profile]
];
const themes = new Set(), palettes = new Set(), sceneSigs = new Set(), typoSigs = new Set(), audioSigs = new Set(), tuples = new Set();
for (const q of QUOTES) {
  const t = q.theme || {};
  if (!t.surfaceBand || !t.surfaceMode || !t.frame || !t.layout || !t.typography || !t.scene || !t.motion || !t.interaction || !t.audio) {
    fail('exclusivity', `${q.id}: incomplete theme`);
    continue;
  }
  for (const k of ['density', 'speed', 'scale', 'angle', 'layers']) if (!(k in (t.scene.params || {}))) fail('exclusivity', `${q.id}: scene.params.${k} missing`);
  for (const k of ['font', 'fontFamily', 'weight', 'style', 'tracking', 'lineHeight', 'align', 'keywordStyle']) if (!(k in t.typography)) fail('exclusivity', `${q.id}: typography.${k} missing`);
  for (const k of ['enter', 'enterMs', 'staggerMs', 'easing', 'exit', 'exitMs']) if (!(k in t.motion)) fail('exclusivity', `${q.id}: motion.${k} missing`);
  for (const k of ['cursorMode', 'intensity', 'secondaryAction']) if (!(k in t.interaction)) fail('exclusivity', `${q.id}: interaction.${k} missing`);
  for (const k of ['profile', 'pitchHz', 'filterCutoff', 'decayMs', 'texture']) if (!(k in t.audio)) fail('exclusivity', `${q.id}: audio.${k} missing`);

  const themeSig = JSON.stringify(t);
  if (themes.has(themeSig)) fail('exclusivity', `${q.id}: duplicate theme`);
  themes.add(themeSig);
  const palSig = JSON.stringify(t.palette);
  if (palettes.has(palSig)) fail('exclusivity', `${q.id}: duplicate palette`);
  palettes.add(palSig);
  const sceneSig = JSON.stringify(t.scene);
  if (sceneSigs.has(sceneSig)) fail('exclusivity', `${q.id}: duplicate scene params`);
  sceneSigs.add(sceneSig);
  const typoSig = JSON.stringify(t.typography);
  if (typoSigs.has(typoSig)) fail('exclusivity', `${q.id}: duplicate typography`);
  typoSigs.add(typoSig);
  const audioSig = JSON.stringify(t.audio);
  if (audioSigs.has(audioSig)) fail('exclusivity', `${q.id}: duplicate audio`);
  audioSigs.add(audioSig);
  const tuple = REQUIRED.map(([, fn]) => fn(q)).join('|');
  if (tuples.has(tuple)) fail('exclusivity', `${q.id}: duplicate visual tuple`);
  tuples.add(tuple);
}
for (let i = 1; i < QUOTES.length; i++) {
  const prev = QUOTES[i - 1], cur = QUOTES[i];
  for (const [name, fn] of REQUIRED) {
    if (fn(prev) === fn(cur)) fail('adjacency', `${prev.id} -> ${cur.id}: repeated ${name} = ${fn(cur)}`);
  }
  if (prev.theme.typography.font === cur.theme.typography.font) fail('adjacency', `${prev.id} -> ${cur.id}: repeated font`);
  if (prev.theme.frame === cur.theme.frame) fail('adjacency', `${prev.id} -> ${cur.id}: repeated frame`);
}
for (let k = 1; k <= 24; k++) {
  const id = String(k).padStart(2, '0');
  const a = QUOTES.find((q) => q.id === 'ar-' + id);
  const b = QUOTES.find((q) => q.id === 'en-' + id);
  if (!a || !b) { fail('cross-language', `pair ar-${id}/en-${id} missing`); continue; }
  for (const [name, fn] of REQUIRED) {
    if (fn(a) === fn(b)) fail('cross-language', `ar-${id}/en-${id}: repeated ${name} = ${fn(a)}`);
  }
  if (a.theme.layout === b.theme.layout) advise('cross-language', `ar-${id}/en-${id}: same layout (${a.theme.layout})`);
}

// ---------- 4. Balance & registration against the live engines ----------
const TIERS = {
  dark: ['dark-void', 'midnight-indigo', 'ember-charcoal', 'bruised-plum', 'oxblood', 'forest-ink'],
  mid: ['cold-slate', 'industrial-concrete', 'muted-sage', 'sea-glass', 'ochre-clay'],
  light: ['warm-parchment', 'archival-bone', 'newsprint', 'blush-paper', 'sky-wash']
};
const bandCounts = {};
for (const q of QUOTES) bandCounts[q.theme.surfaceBand] = (bandCounts[q.theme.surfaceBand] || 0) + 1;
const allBands = Object.values(TIERS).flat();
if (Object.keys(bandCounts).length !== 16) fail('balance', `expected 16 surface bands, got ${Object.keys(bandCounts).length}`);
for (const b of allBands) if (bandCounts[b] !== 3) fail('balance', `band ${b} has ${bandCounts[b] || 0} quotes (need 3)`);
for (const b of Object.keys(bandCounts)) if (!allBands.includes(b)) fail('balance', `unknown surface band ${b}`);
const tierCounts = {};
for (const [tier, bands] of Object.entries(TIERS)) {
  tierCounts[tier] = QUOTES.filter((q) => bands.includes(q.theme.surfaceBand)).length;
  if (tierCounts[tier] !== bands.length * 3) fail('balance', `${tier} tier has ${tierCounts[tier]} quotes (need ${bands.length * 3})`);
}

const uniq = (fn) => Array.from(new Set(QUOTES.map(fn)));
const initNames = new Set((effectsSrc.match(/'([a-z0-9-]+)':\s*init[A-Za-z]+/g) || []).map((s) => s.match(/'([a-z0-9-]+)'/)[1]));
const drawNames = new Set((effectsSrc.match(/'([a-z0-9-]+)':\s*draw[A-Za-z]+/g) || []).map((s) => s.match(/'([a-z0-9-]+)'/)[1]));
for (const name of uniq((q) => q.theme.scene.name)) {
  if (!initNames.has(name)) fail('registration', `scene ${name} missing from effects.js inits`);
  if (!drawNames.has(name)) fail('registration', `scene ${name} missing from effects.js draws`);
}
const cursorListMatch = effectsSrc.match(/const CURSOR_MODES = \[([\s\S]*?)\];/);
const cursorList = cursorListMatch ? Array.from(cursorListMatch[1].matchAll(/'([a-z-]+)'/g)).map((m) => m[1]) : [];
for (const mode of uniq((q) => q.theme.interaction.cursorMode)) if (!cursorList.includes(mode)) fail('registration', `cursor ${mode} not in CURSOR_MODES`);
const audioProfileSet = new Set(Array.from(audioSrc.matchAll(/^\s*'([a-z-]+)':\s*\{/gm)).map((m) => m[1]));
for (const prof of uniq((q) => q.theme.audio.profile)) if (!audioProfileSet.has(prof)) fail('registration', `audio profile ${prof} missing from audio.js RECIPES`);
for (const style of uniq((q) => q.theme.typography.keywordStyle)) if (!stylesSrc.includes(`data-keyword-style="${style}"`)) fail('registration', `keyword style ${style} missing from styles.css`);
for (const name of uniq((q) => q.theme.frame)) if (name !== 'none' && !stylesSrc.includes(`data-frame="${name}"`)) fail('registration', `frame ${name} missing from styles.css`);
for (const name of uniq((q) => q.theme.layout)) if (name !== 'centered' && !stylesSrc.includes(`data-layout="${name}"`)) fail('registration', `layout ${name} missing from styles.css`);
for (const name of uniq((q) => q.theme.interaction.secondaryAction)) if (name !== 'none' && !stylesSrc.includes(`data-secondary="${name}"`)) fail('registration', `secondary action ${name} missing from styles.css`);
for (const name of uniq((q) => q.theme.surfaceMode)) if (name !== 'flat' && !stylesSrc.includes(`data-surface-mode="${name}"`)) fail('registration', `surface mode ${name} missing from styles.css`);
for (const name of uniq((q) => q.theme.motion.enter)) if (!stylesSrc.includes('.anim-' + name)) fail('registration', `enter animation ${name} missing from styles.css`);
for (const name of uniq((q) => q.theme.motion.exit)) if (!stylesSrc.includes('.exit-' + name)) fail('registration', `exit animation ${name} missing from styles.css`);
for (const name of uniq((q) => q.theme.typography.keywordStyle)) {
  if (QUOTES.filter((q) => q.theme.typography.keywordStyle === name).length < 1) fail('variety', `keyword style ${name} unused`);
}
if (uniq((q) => q.theme.typography.keywordStyle).length !== 16) fail('variety', `expected 16 keyword styles, got ${uniq((q) => q.theme.typography.keywordStyle).length}`);

// Cache-version consistency: every local asset link carries the same ?v= tag.
const versions = Array.from(htmlSrc.matchAll(/(?:src|href)="(?:styles\.css|quotes\.js|effects\.js|audio\.js|export\.js|app\.js)\?v=([^"]+)"/g)).map((m) => m[1]);
if (versions.length !== 6) fail('cache', `expected 6 versioned asset links in index.html, got ${versions.length}`);
if (new Set(versions).size > 1) fail('cache', `mixed asset versions: ${Array.from(new Set(versions)).join(', ')}`);

// ---------- Report ----------
const report = {
  ok: failures.length === 0,
  quotes: QUOTES.length,
  ar: ar.length,
  en: en.length,
  tiers: tierCounts,
  bands: Object.keys(bandCounts).length,
  coverage: {
    scenes: uniq((q) => q.theme.scene.name).length,
    keywordStyles: uniq((q) => q.theme.typography.keywordStyle).length,
    audioProfiles: uniq((q) => q.theme.audio.profile).length,
    fonts: uniq((q) => q.theme.typography.font).length,
    bands: Object.keys(bandCounts).length,
    layouts: uniq((q) => q.theme.layout).length,
    frames: uniq((q) => q.theme.frame).length
  },
  minContrast: Object.fromEntries(Object.entries(minContrast).map(([k, v]) => [k, Number(v.toFixed(2))])),
  assetVersion: versions[0] || null,
  failures,
  advisories
};

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Quote Gatekeeper: ${report.ok ? 'PASS' : 'FAIL'}`);
  console.log(`Quotes ${report.quotes} (ar ${report.ar} / en ${report.en}) | tiers dark ${tierCounts.dark} / mid ${tierCounts.mid} / light ${tierCounts.light} | bands ${report.bands}`);
  console.log(`Coverage: scenes ${report.coverage.scenes}, keyword styles ${report.coverage.keywordStyles}, audio profiles ${report.coverage.audioProfiles}, fonts ${report.coverage.fonts}, layouts ${report.coverage.layouts}, frames ${report.coverage.frames}`);
  console.log(`Min contrast: ink/bg ${report.minContrast.inkBg}, ink/surface ${report.minContrast.inkSurface}, keyword/bg ${report.minContrast.kwBg}, accent/bg ${report.minContrast.accentBg}`);
  console.log(`Asset version: ?v=${report.assetVersion}`);
  if (advisories.length) {
    console.log(`Advisories (${advisories.length}):`);
    for (const a of advisories) console.log(`  [${a.gate}] ${a.detail}`);
  }
  if (failures.length) {
    console.log(`Failures (${failures.length}):`);
    for (const f of failures) console.log(`  [${f.gate}] ${f.detail}`);
  }
}
process.exit(report.ok ? 0 : 1);
