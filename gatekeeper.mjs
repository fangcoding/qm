#!/usr/bin/env node
// Quote Gatekeeper — enforced v9.2 contract for every quote in Quote Me.
// Run: node gatekeeper.mjs   (add --json for a machine-readable report)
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
const appSrc = read('app.js');
const exportSrc = read('export.js');

// ---------- Load dataset ----------
const sandbox = { window: {} };
vm.runInNewContext(quotesSrc, sandbox);
const QUOTES = sandbox.window.QUOTES || [];

const failures = [];
const advisories = [];
const fail = (gate, detail) => failures.push({ gate, detail });
const advise = (gate, detail) => advisories.push({ gate, detail });

const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const uniq = (fn) => Array.from(new Set(QUOTES.map(fn)));

function extractLiteral(src, name) {
  const re = new RegExp(`(?:const|let|var)\\s+${name}\\s*=\\s*`);
  const m = re.exec(src);
  if (!m) return null;
  const start = m.index + m[0].length;
  const open = src[start];
  const close = open === '{' ? '}' : open === '[' ? ']' : null;
  if (!close) return null;
  let depth = 0, quote = null, escaped = false;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  return null;
}
function evalLiteral(src, name) {
  const lit = extractLiteral(src, name);
  if (!lit) return null;
  try { return vm.runInNewContext('(' + lit + ')', Object.create(null)); } catch (e) { return null; }
}
function ruleBody(css, selectorRegex) {
  const m = selectorRegex.exec(css);
  return m ? m[1] : '';
}
function ruleBodyAt(css, selector) {
  const idx = css.indexOf(selector);
  if (idx < 0) return '';
  const open = css.indexOf('{', idx);
  if (open < 0) return '';
  const close = css.indexOf('}', open);
  return close < 0 ? '' : css.slice(open + 1, close);
}

// ---------- Contract tables ----------
const EXPECTED_TIERS = {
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
const TIER_TOTALS = { dark: 18, mid: 15, light: 15 };
const SURFACE_FAMILIES = {
  gradient: ['veil', 'crest', 'shoal', 'prism', 'stratus', 'gleam', 'fold', 'wash'],
  mesh: ['loom', 'bloom', 'wisp', 'haze', 'current', 'weave', 'pulse', 'drift'],
  framed: ['relic', 'plate', 'border', 'alcove', 'mount', 'casing', 'trim', 'bezel'],
  split: ['seam', 'bisect', 'schism', 'ridge', 'slash', 'crease', 'hinge', 'meridian'],
  vignette: ['tunnel', 'hearth', 'iris', 'cove', 'hollow', 'well', 'dusk', 'orbit'],
  flat: ['paper', 'matte', 'linen', 'chalk', 'plaster', 'board', 'stone', 'slate']
};
const ALL_SURFACE_MODES = Object.entries(SURFACE_FAMILIES).flatMap(([fam, list]) => list.map((s) => fam + '-' + s));
const FRAME_FAMILIES = ['hairline', 'double', 'corner', 'bracket', 'rule-top', 'rule-bottom', 'side-bar', 'ticket', 'stamp', 'arch', 'grid', 'notch'];
const CLIP_KWS = ['cut-duotone', 'gradient', 'split'];
const CHAR_ANIMS = ['decipher', 'typewriter-pulse', 'typewriter-glow', 'decipher-echo'];
const EXPORT_KW_SPECIALS = ['dotted-water', 'italic-whisper', 'italic-note', 'gradient', 'split', 'cut-duotone', 'caps'];
const LAYOUT_PREFIXES = ['narrow', 'wide', 'centered', 'split', 'left', 'right', 'high', 'low', 'offset-up', 'offset-down'];
const LAYOUT_SPECIALS = ['cradle', 'loft', 'basin', 'spine', 'terrace'];

// ---------- 1. Meaning, script & numbering sync ----------
const CLICHE_PATTERNS = [
  /^(live laugh love|just do it|be the change|everything happens for a reason|follow your dreams)$/i,
  /\bnot\b[^.;]{0,70}\bbut\b/i
];
const WAR_BOAST = /\b(conquer|vanquish|slay (?:my|the) enemies|crush (?:them|my foes)|triumph over (?:all|every)|undefeated|unconquerable)\b/i;
const HAS_ARABIC = /[\u0600-\u06FF]/;
const HAS_LATIN = /[A-Za-z]/;
const AR_DIACRITICS = /[\u064B-\u0652\u0670\u06D6-\u06ED]/;

if (QUOTES.length !== 48) fail('structure', `expected 48 quotes, got ${QUOTES.length}`);
const ar = QUOTES.filter((q) => q.lang === 'ar');
const en = QUOTES.filter((q) => q.lang === 'en');
if (ar.length !== 24) fail('structure', `expected 24 ar, got ${ar.length}`);
if (en.length !== 24) fail('structure', `expected 24 en, got ${en.length}`);

const seenIds = new Set();
let arWithDiacritics = 0;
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
  if (q.lang === 'ar') {
    if (!HAS_ARABIC.test(plain)) fail('script', `${q.id}: Arabic quote has no Arabic letters`);
    if (HAS_LATIN.test(plain)) fail('script', `${q.id}: Arabic quote contains Latin letters`);
    if (AR_DIACRITICS.test(plain)) arWithDiacritics++;
  } else if (q.lang === 'en') {
    if (!HAS_LATIN.test(plain)) fail('script', `${q.id}: English quote has no Latin letters`);
    if (HAS_ARABIC.test(plain)) fail('script', `${q.id}: English quote contains Arabic letters`);
  }
}
if (arWithDiacritics < 1) fail('script', 'no Arabic diacritics preserved in dataset');

// ---------- 2. Keyword, palette & contrast contract ----------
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
    if (q.lang === 'ar' && !HAS_ARABIC.test(kwText)) fail('keyword', `${q.id}: Arabic quote keyword has no Arabic letters`);
    if (q.lang === 'en' && !HAS_LATIN.test(kwText)) fail('keyword', `${q.id}: English quote keyword has no Latin letters`);
  }
  const p = q.theme && q.theme.palette;
  if (!p) { fail('keyword', `${q.id}: missing palette`); continue; }
  let paletteValid = true;
  for (const k of ['bg', 'surface', 'ink', 'keyword', 'accent', 'border']) {
    if (!/^#[0-9a-fA-F]{6}$/.test(p[k] || '')) { fail('keyword', `${q.id}: palette.${k} invalid`); paletteValid = false; }
  }
  if (paletteValid) {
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
  const kwStyle = q.theme && q.theme.typography && q.theme.typography.keywordStyle;
  if (CLIP_KWS.includes(kwStyle)) {
    const sel = `.stage[data-keyword-style="${kwStyle}"] .quote-text .keyword .word`;
    const body = ruleBodyAt(stylesSrc, sel);
    if (!body) fail('keyword', `${q.id}: ${kwStyle} inner .word clip rule missing in styles.css`);
    else if (!/background-clip:\s*text/.test(body) || !/-webkit-text-fill-color:\s*transparent/.test(body)) {
      fail('keyword', `${q.id}: ${kwStyle} inner .word clip rule incomplete`);
    }
  }
}

// ---------- 3. Exclusivity & adjacency ----------
const REQUIRED = [
  ['surfaceBand', (q) => q.theme.surfaceBand],
  ['surfaceMode', (q) => q.theme.surfaceMode],
  ['frame', (q) => q.theme.frame],
  ['layout', (q) => q.theme.layout],
  ['font', (q) => q.theme.typography && q.theme.typography.font],
  ['keywordStyle', (q) => q.theme.typography && q.theme.typography.keywordStyle],
  ['scene', (q) => q.theme.scene && q.theme.scene.name],
  ['enter', (q) => q.theme.motion && q.theme.motion.enter],
  ['exit', (q) => q.theme.motion && q.theme.motion.exit],
  ['cursorMode', (q) => q.theme.interaction && q.theme.interaction.cursorMode],
  ['secondaryAction', (q) => q.theme.interaction && q.theme.interaction.secondaryAction],
  ['audio.profile', (q) => q.theme.audio && q.theme.audio.profile],
  ['easing', (q) => q.theme.motion && q.theme.motion.easing]
];
const themes = new Set(), palettes = new Set(), sceneSigs = new Set(), typoSigs = new Set(), audioSigs = new Set();
const seenAxis = Object.fromEntries(REQUIRED.map(([name]) => [name, new Map()]));
for (const q of QUOTES) {
  const t = q.theme || {};
  if (!t.surfaceBand || !t.surfaceMode || !t.frame || !t.layout || !t.palette || !t.typography || !t.scene || !t.motion || !t.interaction || !t.audio) {
    fail('exclusivity', `${q.id}: incomplete theme`);
    continue;
  }
  for (const k of ['density', 'speed', 'scale', 'angle', 'layers']) if (!(k in (t.scene.params || {}))) fail('exclusivity', `${q.id}: scene.params.${k} missing`);
  for (const k of ['font', 'fontFamily', 'weight', 'style', 'tracking', 'lineHeight', 'align', 'keywordStyle', 'keywordWeight', 'capsWeight']) if (!(k in t.typography)) fail('exclusivity', `${q.id}: typography.${k} missing`);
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

  for (const [name, fn] of REQUIRED) {
    const val = String(fn(q));
    if (seenAxis[name].has(val)) fail('exclusivity', `${q.id}: duplicate ${name} = ${val} (also ${seenAxis[name].get(val)})`);
    else seenAxis[name].set(val, q.id);
  }
  if (!/^cubic-bezier\(/.test(t.motion.easing || '')) fail('exclusivity', `${q.id}: invalid easing ${t.motion.easing}`);
  if (!(t.motion.enterMs >= 780 && t.motion.enterMs <= 1068)) fail('exclusivity', `${q.id}: enterMs ${t.motion.enterMs} outside 780..1068`);
  if (!(t.motion.staggerMs >= 22 && t.motion.staggerMs <= 62)) fail('exclusivity', `${q.id}: staggerMs ${t.motion.staggerMs} outside 22..62`);
  if (!(t.motion.exitMs >= 360 && t.motion.exitMs <= 558)) fail('exclusivity', `${q.id}: exitMs ${t.motion.exitMs} outside 360..558`);
}

function comparePair(a, b, label) {
  for (const [name, fn] of REQUIRED) {
    if (fn(a) === fn(b)) fail('adjacency', `${label}: repeated ${name} = ${fn(a)}`);
  }
  if (a.theme.palette.bg === b.theme.palette.bg && a.theme.palette.ink === b.theme.palette.ink) fail('adjacency', `${label}: shared bg/ink pair`);
}
for (let i = 1; i < QUOTES.length; i++) comparePair(QUOTES[i - 1], QUOTES[i], `${QUOTES[i - 1].id}/${QUOTES[i].id}`);
for (let k = 1; k <= 24; k++) {
  const id = String(k).padStart(2, '0');
  const a = QUOTES.find((q) => q.id === 'ar-' + id);
  const b = QUOTES.find((q) => q.id === 'en-' + id);
  if (!a || !b) { fail('cross-language', `pair ar-${id}/en-${id} missing`); continue; }
  comparePair(a, b, `ar-${id}/en-${id}`);
}
{
  const a = QUOTES.find((q) => q.id === 'ar-05'), b = QUOTES.find((q) => q.id === 'en-06');
  if (!a || !b) fail('cross-language', 'semantic pair ar-05/en-06 missing');
  else comparePair(a, b, 'ar-05/en-06');
}

// ---------- 4. Balance, contract families & CSV/DOM registration ----------
const bandCounts = {};
for (const q of QUOTES) bandCounts[q.theme.surfaceBand] = (bandCounts[q.theme.surfaceBand] || 0) + 1;
const allBands = Object.values(EXPECTED_TIERS).flat();
if (Object.keys(bandCounts).length !== 48) fail('balance', `expected 48 surface bands, got ${Object.keys(bandCounts).length}`);
for (const b of allBands) if (bandCounts[b] !== 1) fail('balance', `band ${b} has ${bandCounts[b] || 0} quotes (need 1)`);
for (const b of Object.keys(bandCounts)) if (!allBands.includes(b)) fail('balance', `unknown surface band ${b}`);
const bandTier = new Map();
for (const [tier, bands] of Object.entries(EXPECTED_TIERS)) for (const b of bands) bandTier.set(b, tier);
const tierCounts = { dark: 0, mid: 0, light: 0 };
for (const q of QUOTES) {
  const tier = bandTier.get(q.theme.surfaceBand);
  if (tier) tierCounts[tier]++;
  else fail('balance', `${q.id}: band ${q.theme.surfaceBand} has no tier`);
}
for (const tier of Object.keys(TIER_TOTALS)) {
  if (tierCounts[tier] !== TIER_TOTALS[tier]) fail('balance', `${tier} tier has ${tierCounts[tier]} quotes (need ${TIER_TOTALS[tier]})`);
}

// Surface mode contract.
const modeFamilyCounts = {};
for (const q of QUOTES) {
  const mode = q.theme.surfaceMode;
  const [fam, suffix] = String(mode).split('-');
  modeFamilyCounts[fam] = (modeFamilyCounts[fam] || 0) + 1;
  if (!SURFACE_FAMILIES[fam] || !SURFACE_FAMILIES[fam].includes(suffix)) fail('surface-mode', `${q.id}: invalid surface mode ${mode}`);
}
for (const fam of Object.keys(SURFACE_FAMILIES)) {
  if (modeFamilyCounts[fam] !== 8) fail('surface-mode', `surface family ${fam} has ${modeFamilyCounts[fam] || 0} quotes (need 8)`);
  if (!stylesSrc.includes(`html[data-surface-mode^="${fam}"]`)) fail('registration', `surface family base ${fam} missing in styles.css`);
}
for (const mode of ALL_SURFACE_MODES) {
  const body = ruleBody(stylesSrc, new RegExp(`html\\[data-surface-mode="${escRe(mode)}"\\]\\s*\\{([^}]*)\\}`));
  if (!body || !/--sm-/.test(body)) fail('registration', `surface mode ${mode} missing parameter rule in styles.css`);
}

// Frame families: 12 x 4 variants.
const frames = uniq((q) => q.theme.frame);
if (frames.length !== 48) fail('variety', `expected 48 frames, got ${frames.length}`);
const frameFamilyCounts = Object.fromEntries(FRAME_FAMILIES.map((f) => [f, 0]));
for (const frame of frames) {
  const fam = FRAME_FAMILIES.find((f) => frame.startsWith(f + '-'));
  if (!fam) { fail('variety', `frame ${frame} not in a contract family`); continue; }
  frameFamilyCounts[fam]++;
  if (!stylesSrc.includes(`data-frame="${frame}"`)) fail('registration', `frame ${frame} missing from styles.css`);
}
for (const fam of FRAME_FAMILIES) {
  if (frameFamilyCounts[fam] !== 4) fail('variety', `frame family ${fam} has ${frameFamilyCounts[fam]} quotes (need 4)`);
  if (!stylesSrc.includes(`data-frame^="${fam}"`)) fail('registration', `frame family base ${fam} missing from styles.css`);
}

const layouts = uniq((q) => q.theme.layout);
if (layouts.length !== 48) fail('variety', `expected 48 layouts, got ${layouts.length}`);
for (const name of layouts) if (!stylesSrc.includes(`data-layout="${name}"`)) fail('registration', `layout ${name} missing from styles.css`);

const kwStyles = uniq((q) => q.theme.typography.keywordStyle);
if (kwStyles.length !== 48) fail('variety', `expected 48 keyword styles, got ${kwStyles.length}`);
for (const name of kwStyles) if (!stylesSrc.includes(`data-keyword-style="${name}"`)) fail('registration', `keyword style ${name} missing from styles.css`);
const actualClipKws = kwStyles.filter((s) => CLIP_KWS.includes(s)).sort();
if (actualClipKws.join(',') !== CLIP_KWS.join(',')) fail('variety', `clip keyword styles ${JSON.stringify(actualClipKws)} (need ${CLIP_KWS.join(',')})`);

const enters = uniq((q) => q.theme.motion.enter);
const exits = uniq((q) => q.theme.motion.exit);
if (enters.length !== 48) fail('variety', `expected 48 enter animations, got ${enters.length}`);
if (exits.length !== 48) fail('variety', `expected 48 exit animations, got ${exits.length}`);
for (const name of enters) {
  if (!new RegExp(`\\.quote-text\\.anim-${escRe(name)}(?![a-z0-9-])`).test(stylesSrc)) fail('registration', `enter animation ${name} missing from styles.css`);
}
for (const name of exits) {
  if (!new RegExp(`\\.quote-text\\.exit-${escRe(name)}(?![a-z0-9-])\\.is-exiting`).test(stylesSrc)) fail('registration', `exit animation ${name} missing from styles.css`);
}
const usedCharAnims = enters.filter((n) => CHAR_ANIMS.includes(n));
if (usedCharAnims.length !== 4 || CHAR_ANIMS.some((n) => !usedCharAnims.includes(n))) fail('variety', `char animations ${JSON.stringify(usedCharAnims)}`);
if (!quotesSrc.includes('easing')) { /* easing presence is validated per quote above */ }

const secondaries = uniq((q) => q.theme.interaction.secondaryAction);
if (secondaries.length !== 48) fail('variety', `expected 48 secondary actions, got ${secondaries.length}`);
for (const name of secondaries) if (!stylesSrc.includes(`data-secondary="${name}"`)) fail('registration', `secondary action ${name} missing from styles.css`);

// ---------- 5. CSS guards & RTL/Arabic shaping ----------
const quoteTextRule = ruleBody(stylesSrc, /(?:^|\n)\.quote-text\s*\{([^}]*)\}/);
const keywordRule = ruleBody(stylesSrc, /(?:^|\n)\.quote-text \.keyword\s*\{([^}]*)\}/);
for (const [label, rule] of [['.quote-text', quoteTextRule], ['.quote-text .keyword', keywordRule]]) {
  if (!/hyphens:\s*none/.test(rule)) fail('css-guard', `${label}: hyphens: none missing`);
  if (!/-webkit-hyphens:\s*none/.test(rule)) fail('css-guard', `${label}: -webkit-hyphens: none missing`);
  if (!/word-break:\s*normal/.test(rule)) fail('css-guard', `${label}: word-break: normal missing`);
  if (!/overflow-wrap:\s*normal/.test(rule)) fail('css-guard', `${label}: overflow-wrap: normal missing`);
}
if (!/font-synthesis:\s*none/.test(quoteTextRule)) fail('css-guard', '.quote-text: font-synthesis: none missing');
if (!/font-weight:\s*var\(--quote-weight/.test(quoteTextRule)) fail('css-guard', '.quote-text: --quote-weight consumer missing');
if (!/font-style:\s*var\(--quote-style/.test(quoteTextRule)) fail('css-guard', '.quote-text: --quote-style consumer missing');
if (!/font-weight:\s*var\(--keyword-weight/.test(keywordRule)) fail('css-guard', '.keyword: --keyword-weight consumer missing');
const overflowRule = ruleBody(stylesSrc, /(?:^|\n)\.quote-text\.is-overflowing[^{]*\{([^}]*)\}/);
if (!/overflow-wrap:\s*break-word/.test(overflowRule)) fail('css-guard', '.is-overflowing overflow-wrap fallback missing');
if (!/\.quote-text\.is-overflowing \.word\s*\{[^}]*display:\s*inline/.test(stylesSrc)) fail('css-guard', '.is-overflowing .word inline fallback missing');
if (!/\.stage\[data-keyword-style="caps"\][\s\S]*?font-weight:\s*var\(--caps-weight/.test(stylesSrc)) fail('css-guard', 'caps --caps-weight consumer missing');
if (!/\.stage\[dir="rtl"\]/.test(stylesSrc)) fail('css-guard', 'RTL rules missing in styles.css');

// ---------- 6. Google Fonts loading & no synthetic bold/italic ----------
const fontUrlMatch = htmlSrc.match(/https:\/\/fonts\.googleapis\.com\/css2\?([^"']+)/);
if (!fontUrlMatch) fail('fonts', 'Google Fonts css2 link missing from index.html');
const loadedFonts = new Map();
if (fontUrlMatch) {
  const params = new URLSearchParams(fontUrlMatch[1]);
  const familyParams = params.getAll('family');
  for (const raw of familyParams) {
    const decoded = raw.replace(/\+/g, ' ');
    const [namePart, rest] = decoded.split(':');
    const family = namePart.trim();
    const faces = { normal: new Set(), italic: new Set() };
    if (!rest) faces.normal.add(400);
    else if (rest.startsWith('wght@')) for (const w of rest.slice(5).split(';')) faces.normal.add(Number(w));
    else if (rest.startsWith('ital,wght@')) {
      for (const pair of rest.slice(9).split(';')) {
        const [it, w] = pair.split(',').map(Number);
        (it ? faces.italic : faces.normal).add(w);
      }
    } else if (rest.startsWith('ital@')) {
      for (const it of rest.slice(5).split(';')) {
        const v = Number(it);
        if (v === 1) faces.italic.add(400); else faces.normal.add(400);
      }
    } else {
      fail('fonts', `unrecognized Google Fonts axis spec for ${family}: ${rest}`);
    }
    if (loadedFonts.has(family)) fail('fonts', `duplicate Google Fonts family ${family}`);
    loadedFonts.set(family, faces);
  }
  if (familyParams.length !== 48) fail('fonts', `expected 48 Google Fonts families, got ${familyParams.length}`);
  if (loadedFonts.size !== 48) fail('fonts', `expected 48 unique loaded families, got ${loadedFonts.size}`);
  if (params.get('display') !== 'swap') fail('fonts', 'Google Fonts display=swap missing');
}
if (!htmlSrc.includes('<link rel="preconnect" href="https://fonts.googleapis.com"')) fail('fonts', 'Google Fonts preconnect missing');
if (!/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin/.test(htmlSrc)) fail('fonts', 'gstatic preconnect missing');
if (!/<meta charset="UTF-8"/i.test(htmlSrc)) fail('script', 'UTF-8 charset meta missing');

const fontMap = evalLiteral(appSrc, 'FONT_MAP');
if (!fontMap || Object.keys(fontMap).length !== 48) fail('fonts', `app.js FONT_MAP expected 48 entries, got ${fontMap ? Object.keys(fontMap).length : 0}`);
else {
  for (const q of QUOTES) {
    const typo = q.theme.typography;
    const mapped = fontMap[typo.font];
    if (!mapped) { fail('fonts', `${q.id}: font key ${typo.font} missing from FONT_MAP`); continue; }
    const mapFamily = /'([^']+)'/.exec(mapped);
    if (!mapFamily) { fail('fonts', `${q.id}: FONT_MAP value malformed for ${typo.font}`); continue; }
    if (mapFamily[1] !== /^'([^']+)'/.exec(typo.fontFamily || '')?.[1]) fail('fonts', `${q.id}: fontFamily does not match FONT_MAP`);
    if (!loadedFonts.has(mapFamily[1])) fail('fonts', `${q.id}: family ${mapFamily[1]} not requested in index.html`);
  }
}

const italicQuotes = [], capsQuotes = [], italicNoteQuotes = [];
for (const q of QUOTES) {
  const typo = q.theme.typography;
  const familyMatch = /^'([^']+)',\s*[a-z-]+$/.exec(typo.fontFamily || '');
  const family = familyMatch ? familyMatch[1] : null;
  if (!family) { fail('fonts', `${q.id}: malformed fontFamily ${typo.fontFamily}`); continue; }
  const faces = loadedFonts.get(family);
  if (!faces) { fail('fonts', `${q.id}: font family ${family} not loaded`); continue; }
  const weight = Number(typo.weight), kwWeight = Number(typo.keywordWeight), capsWeight = Number(typo.capsWeight);
  if (!Number.isInteger(weight) || !faces.normal.has(weight)) fail('fonts', `${q.id}: weight ${typo.weight} not loaded for ${family}`);
  if (typo.style === 'italic') {
    italicQuotes.push(q.id);
    if (!faces.italic.has(weight)) fail('fonts', `${q.id}: italic weight ${weight} not loaded for ${family}`);
  } else if (typo.style === 'normal') {
    if (!faces.normal.has(weight)) fail('fonts', `${q.id}: normal weight ${weight} not loaded for ${family}`);
  } else fail('fonts', `${q.id}: invalid font style ${typo.style}`);
  if (!Number.isInteger(kwWeight)) fail('fonts', `${q.id}: keywordWeight invalid`);
  else {
    const kwFaces = typo.keywordStyle === 'italic-note' ? faces.italic : faces.normal;
    if (!kwFaces.has(kwWeight)) fail('fonts', `${q.id}: keyword weight ${kwWeight} not loaded for ${family}`);
    const has700 = faces.normal.has(700);
    if (has700 && kwWeight !== 700) fail('fonts', `${q.id}: keyword weight must use loaded 700 for ${family}`);
    if (!has700 && faces.normal.size === 1 && kwWeight !== Array.from(faces.normal)[0]) fail('fonts', `${q.id}: single-weight family ${family} must use its only loaded weight`);
  }
  if (typo.keywordStyle === 'italic-note') {
    italicNoteQuotes.push(q.id);
    if (!faces.italic.size) fail('fonts', `${q.id}: italic-note requested for family without loaded italic ${family}`);
  }
  if (typo.keywordStyle === 'caps') {
    capsQuotes.push(q.id);
    if (!Number.isInteger(capsWeight) || !faces.normal.has(capsWeight) || capsWeight !== 800) fail('fonts', `${q.id}: caps requires loaded 800 face (got ${typo.capsWeight})`);
  } else if (capsWeight !== kwWeight) fail('fonts', `${q.id}: capsWeight ${typo.capsWeight} should equal keywordWeight ${typo.keywordWeight}`);
}
if (italicQuotes.join(',') !== 'en-01') fail('fonts', `only en-01 may use italic quote style (got ${italicQuotes.join(',') || 'none'})`);
if (italicNoteQuotes.join(',') !== 'en-01') fail('fonts', `only en-01 may use italic-note (got ${italicNoteQuotes.join(',') || 'none'})`);
if (capsQuotes.length !== 1 || capsQuotes[0] !== 'en-16') fail('fonts', `caps must be only en-16 (got ${capsQuotes.join(',') || 'none'})`);
const en16 = QUOTES.find((q) => q.id === 'en-16');
if (en16 && (en16.theme.typography.font !== 'enOrbitron' || Number(en16.theme.typography.capsWeight) !== 800)) fail('fonts', 'en-16 caps must be Orbitron 800');

// ---------- 7. app.js guard & theme wiring ----------
const appBandTiers = evalLiteral(appSrc, 'BAND_TIERS');
if (!appBandTiers) fail('app', 'app.js BAND_TIERS missing');
else {
  for (const tier of Object.keys(EXPECTED_TIERS)) {
    const got = Array.isArray(appBandTiers[tier]) ? appBandTiers[tier] : [];
    const want = EXPECTED_TIERS[tier];
    if (got.length !== want.length || want.some((b) => !got.includes(b))) fail('app', `app.js BAND_TIERS.${tier} does not match contract`);
  }
}
for (const field of ['band', 'surfaceMode', 'tier', 'quoteId', 'lang', 'mood', 'scene', 'surfaceBand', 'frame', 'layout', 'keywordStyle', 'enter', 'exit', 'cursorMode', 'secondary', 'align', 'easing']) {
  if (!new RegExp(`\\.dataset\\.${field}\\s*=`).test(appSrc)) fail('app', `app.js never sets dataset.${field}`);
}
for (const cssVar of ['--quote-weight', '--quote-style', '--keyword-weight', '--caps-weight', '--ease', '--enter-ms', '--stagger-ms', '--exit-ms']) {
  if (!appSrc.includes(`'${cssVar}'`)) fail('app', `app.js never sets ${cssVar}`);
}
if (!appSrc.includes("classList.add('is-overflowing')") || !appSrc.includes("classList.remove('is-overflowing')")) fail('app', 'is-overflowing fallback toggle missing');
const scramblePools = evalLiteral(appSrc, 'SCRAMBLE_POOLS');
if (!scramblePools) fail('app', 'SCRAMBLE_POOLS missing');
else {
  if (!/^[\u0600-\u06FF]+$/.test(scramblePools.ar || '') || AR_DIACRITICS.test(scramblePools.ar || '')) fail('app', 'SCRAMBLE_POOLS.ar must be bare Arabic letters only');
  if (!/^[A-Za-z]+$/.test(scramblePools.en || '')) fail('app', 'SCRAMBLE_POOLS.en must be bare Latin letters only');
}
if (!appSrc.includes("lang === 'ar' ? 'rtl' : 'ltr'") || !appSrc.includes("stage.setAttribute('dir', dir)")) fail('app', 'RTL direction wiring missing');
if (!appSrc.includes('Intl.Segmenter') || !appSrc.includes("granularity: 'grapheme'")) fail('app', 'grapheme segmentation for Arabic diacritics missing');

// ---------- 8. effects.js scenes & 48 pointer modes ----------
const initNames = new Set(Array.from(effectsSrc.matchAll(/'([a-z0-9-]+)':\s*init[A-Za-z]+/g), (m) => m[1]));
const drawNames = new Set(Array.from(effectsSrc.matchAll(/'([a-z0-9-]+)':\s*draw[A-Za-z]+/g), (m) => m[1]));
if (initNames.size !== 48) fail('effects', `effects.js inits expected 48, got ${initNames.size}`);
if (drawNames.size !== 48) fail('effects', `effects.js draws expected 48, got ${drawNames.size}`);
for (const name of uniq((q) => q.theme.scene.name)) {
  if (!initNames.has(name)) fail('registration', `scene ${name} missing from effects.js inits`);
  if (!drawNames.has(name)) fail('registration', `scene ${name} missing from effects.js draws`);
}
const cursorList = evalLiteral(effectsSrc, 'CURSOR_MODES');
if (!Array.isArray(cursorList) || cursorList.length !== 48) fail('effects', `effects.js CURSOR_MODES expected 48, got ${Array.isArray(cursorList) ? cursorList.length : 0}`);
else {
  if (new Set(cursorList).size !== 48) fail('effects', `effects.js CURSOR_MODES has duplicates`);
  for (const mode of uniq((q) => q.theme.interaction.cursorMode)) {
    if (!cursorList.includes(mode)) fail('registration', `cursor ${mode} not in CURSOR_MODES`);
    if (!effectsSrc.includes(`cursorMode === '${mode}'`)) fail('registration', `cursor ${mode} has no drawCursor branch`);
  }
}
if (!effectsSrc.includes('function initDebt') || !effectsSrc.includes('function drawDebt')) fail('effects', 'debt-ledger scene handlers missing');

// ---------- 9. audio.js 48 recipes ----------
const recipes = evalLiteral(audioSrc, 'RECIPES');
if (!recipes) fail('audio', 'audio.js RECIPES missing');
else {
  const recipeKeys = Object.keys(recipes);
  if (recipeKeys.length !== 48) fail('audio', `audio.js RECIPES expected 48, got ${recipeKeys.length}`);
  const quoteProfiles = uniq((q) => q.theme.audio.profile);
  for (const prof of quoteProfiles) {
    if (!recipes[prof]) fail('registration', `audio profile ${prof} missing from audio.js RECIPES`);
    else {
      const r = recipes[prof];
      if (!Array.isArray(r.partials) || !r.partials.length) fail('audio', `${prof}: partials missing`);
      if (!(Number(r.dur) > 0.2) || !(Number(r.attack) >= 0)) fail('audio', `${prof}: invalid dur/attack`);
      if (!(Number(r.noise) >= 0 && Number(r.noise) <= 1)) fail('audio', `${prof}: invalid noise`);
      if (!['lowpass', 'highpass', 'bandpass'].includes(r.filter)) fail('audio', `${prof}: invalid filter`);
    }
  }
  for (const key of recipeKeys) if (!quoteProfiles.includes(key)) fail('audio', `unused audio recipe ${key}`);
}
for (const token of ['qm_muted', 'window.AudioEngine', 'cancelPending', 'activeVoices', 'getState', 'gestureSeen']) {
  if (!audioSrc.includes(token)) fail('audio', `audio.js missing ${token}`);
}

// ---------- 10. export.js v9.2 canvas readiness ----------
if (!/const W = 1080,\s*H = 1350/.test(exportSrc)) fail('export', 'export.js canvas dims not 1080x1350');
if (!/window\.__renderCard\s*=\s*renderCard/.test(exportSrc) || !/window\.exportCard\s*=\s*exportCard/.test(exportSrc)) fail('export', 'export.js does not expose __renderCard/exportCard');
for (const fn of ['renderCard', 'drawSurface', 'drawFrame', 'drawKeyword', 'fontsFor', 'layoutConfig', 'frameConfig']) {
  if (!new RegExp(`(?:async\\s+)?function\\s+${fn}\\s*\\(`).test(exportSrc)) fail('export', `export.js missing function ${fn}`);
}
const surfParams = evalLiteral(exportSrc, 'SURFACE_PARAMS');
const bandTextures = evalLiteral(exportSrc, 'BAND_TEXTURES');
const frameSuffixes = evalLiteral(exportSrc, 'FRAME_SUFFIXES');
const frameParams = evalLiteral(exportSrc, 'FRAME_PARAMS');
const kwParams = evalLiteral(exportSrc, 'KW_PARAMS');
if (!surfParams || Object.keys(surfParams).length !== 48) fail('export', `export.js SURFACE_PARAMS expected 48, got ${surfParams ? Object.keys(surfParams).length : 0}`);
else for (const mode of uniq((q) => q.theme.surfaceMode)) if (!(mode in surfParams)) fail('export', `export.js SURFACE_PARAMS missing ${mode}`);
if (!bandTextures || Object.keys(bandTextures).length !== 48) fail('export', `export.js BAND_TEXTURES expected 48, got ${bandTextures ? Object.keys(bandTextures).length : 0}`);
else for (const band of uniq((q) => q.theme.surfaceBand)) if (!(band in bandTextures)) fail('export', `export.js BAND_TEXTURES missing ${band}`);
if (!frameSuffixes || Object.keys(frameSuffixes).length !== 12) fail('export', `export.js FRAME_SUFFIXES expected 12 families, got ${frameSuffixes ? Object.keys(frameSuffixes).length : 0}`);
else {
  const suffixFrames = [];
  for (const fam of FRAME_FAMILIES) {
    const arr = frameSuffixes[fam];
    if (!Array.isArray(arr) || arr.length !== 4) { fail('export', `export.js FRAME_SUFFIXES.${fam} expected 4 variants`); continue; }
    for (const suf of arr) suffixFrames.push(fam + '-' + suf);
  }
  const wantFrames = uniq((q) => q.theme.frame);
  for (const f of wantFrames) if (!suffixFrames.includes(f)) fail('export', `export.js frame ${f} unreachable via FRAME_SUFFIXES`);
  if (suffixFrames.length !== 48) fail('export', `export.js FRAME_SUFFIXES total ${suffixFrames.length}, expected 48`);
}
if (!frameParams || Object.keys(frameParams).length !== 12) fail('export', `export.js FRAME_PARAMS expected 12 families, got ${frameParams ? Object.keys(frameParams).length : 0}`);
else for (const fam of FRAME_FAMILIES) if (!Array.isArray(frameParams[fam]) || frameParams[fam].length !== 4) fail('export', `export.js FRAME_PARAMS.${fam} expected 4 variants`);
const specialsMatch = exportSrc.match(/const specials = \[([^\]]+)\]/);
const exportSpecials = specialsMatch ? Array.from(specialsMatch[1].matchAll(/'([a-z-]+)'/g), (m) => m[1]) : [];
if (exportSpecials.length !== EXPORT_KW_SPECIALS.length || EXPORT_KW_SPECIALS.some((s) => !exportSpecials.includes(s))) fail('export', `export.js keyword specials mismatch: ${JSON.stringify(exportSpecials)}`);
if (!kwParams) fail('export', 'export.js KW_PARAMS missing');
else {
  const kwCoverage = new Set([...Object.keys(kwParams), ...exportSpecials]);
  if (kwCoverage.size !== 48) fail('export', `export.js keyword style coverage ${kwCoverage.size}/48`);
  for (const style of uniq((q) => q.theme.typography.keywordStyle)) if (!kwCoverage.has(style)) fail('export', `export.js keyword style ${style} unhandled`);
  for (const style of EXPORT_KW_SPECIALS) if (style in kwParams) fail('export', `export.js special keyword ${style} duplicated in KW_PARAMS`);
}
if (!/clipped = style === 'gradient' \|\| style === 'split' \|\| style === 'cut-duotone'/.test(exportSrc)) fail('export', 'export.js clip-paint keyword branch missing');
for (const token of ['keywordWeight', 'capsWeight', 'italic-note', 'kwItalic', 'kwFontWeight']) {
  if (!exportSrc.includes(token)) fail('export', `export.js missing typography token ${token}`);
}
for (const name of LAYOUT_SPECIALS) if (!exportSrc.includes(`name === '${name}'`)) fail('export', `export.js layoutConfig missing special ${name}`);
for (const prefix of LAYOUT_PREFIXES) if (!exportSrc.includes(`name.indexOf('${prefix}')`)) fail('export', `export.js layoutConfig missing prefix ${prefix}`);
for (const layout of uniq((q) => q.theme.layout)) {
  if (!LAYOUT_SPECIALS.includes(layout) && !LAYOUT_PREFIXES.some((p) => layout.startsWith(p))) fail('export', `export.js layout ${layout} not covered`);
}

// ---------- 10b. v9.3 multi-ratio export coverage ----------
const EXPECTED_RATIOS = {
  '4:5': { w: 1080, h: 1350 },
  '9:16': { w: 1080, h: 1920 },
  '1:1': { w: 1080, h: 1080 }
};
const exportRatios = evalLiteral(exportSrc, 'EXPORT_RATIOS');
if (!exportRatios) fail('export', 'export.js EXPORT_RATIOS missing');
else {
  const ratioKeys = Object.keys(exportRatios);
  const wantKeys = Object.keys(EXPECTED_RATIOS);
  if (ratioKeys.length !== wantKeys.length || wantKeys.some((k) => !ratioKeys.includes(k))) {
    fail('export', `EXPORT_RATIOS expected ${wantKeys.join('/')}, got ${ratioKeys.join('/') || 'none'}`);
  }
  for (const [k, dim] of Object.entries(EXPECTED_RATIOS)) {
    const r = exportRatios[k];
    if (!r) continue;
    if (r.w !== dim.w || r.h !== dim.h) fail('export', `EXPORT_RATIOS ${k} expected ${dim.w}x${dim.h}, got ${r.w}x${r.h}`);
    for (const field of ['blockTop', 'blockBottom', 'maxSize', 'metaOffset', 'footerOffset']) {
      if (!(Number(r[field]) > 0)) fail('export', `EXPORT_RATIOS ${k} missing positive ${field}`);
    }
    if (!(r.blockBottom > r.blockTop)) fail('export', `EXPORT_RATIOS ${k} block bounds inverted`);
    if (!(Number(r.blockBottom) < dim.h - Number(r.metaOffset))) fail('export', `EXPORT_RATIOS ${k} quote block overlaps meta zone`);
    if (!(Number(r.metaOffset) > Number(r.footerOffset))) fail('export', `EXPORT_RATIOS ${k} meta/footer offsets collide`);
  }
}
if (!/const DEFAULT_EXPORT_RATIO = '4:5'/.test(exportSrc)) fail('export', 'export.js DEFAULT_EXPORT_RATIO must be 4:5');
if (!/function normalizeExportRatio\s*\(/.test(exportSrc)) fail('export', 'export.js normalizeExportRatio missing');
if (!/function exportScale\s*\(/.test(exportSrc)) fail('export', 'export.js exportScale missing');
if (!/window\.EXPORT_RATIOS\s*=\s*EXPORT_RATIOS/.test(exportSrc)) fail('export', 'export.js does not expose window.EXPORT_RATIOS');
if (!/window\.DEFAULT_EXPORT_RATIO\s*=\s*DEFAULT_EXPORT_RATIO/.test(exportSrc)) fail('export', 'export.js does not expose window.DEFAULT_EXPORT_RATIO');
for (const token of ['renderCard(q, ratio)', 'exportCard(q, ratio)', 'canvas._qmMeta', 'fontSize', 'overflowW', 'overflowH', 'drawBandTexture', 'drawFrame', 'fitQuote']) {
  if (!exportSrc.includes(token)) fail('export', `export.js multi-ratio token missing: ${token}`);
}
if (!/function wrapLines[\s\S]{0,220}ctx\.font\s*=\s*f\.base;\s*const spaceW\s*=\s*ctx\.measureText\(' '\)/.test(exportSrc)) {
  fail('export', 'wrapLines must set ctx.font before measuring word spaces');
}
if (!/const W = 1080, H = 1350, PAD = 96, FRAME_GAP = 42;/.test(exportSrc)) fail('export', 'base canvas constants changed');
if (!/localStorage\.getItem\(EXPORT_RATIO_KEY\)/.test(appSrc) || !/localStorage\.setItem\(EXPORT_RATIO_KEY,\s*exportRatio\)/.test(appSrc)) {
  fail('app', 'app.js qm_export_ratio_v1 persistence missing');
}
if (!appSrc.includes("EXPORT_RATIO_KEY = 'qm_export_ratio_v1'")) fail('app', 'app.js EXPORT_RATIO_KEY must be qm_export_ratio_v1');
if (!appSrc.includes('window.exportCard(current, exportRatio)')) fail('app', 'app.js export trigger must pass selected ratio');
if (!appSrc.includes('exportRatio,') || !appSrc.includes('exportDims:')) fail('app', 'app.js __qmState must expose exportRatio/exportDims');
if (!/\.ratio-btn\.active\s*\{/.test(stylesSrc)) fail('css-guard', 'ratio selector active style missing');
if (!/\.ratio-options\s*\{[^}]*grid-template-columns:\s*repeat\(3/.test(stylesSrc)) fail('css-guard', 'ratio selector must be a 3-column grid');
for (const rk of Object.keys(EXPECTED_RATIOS)) {
  if (!new RegExp(`class="ratio-btn[^"]*"[^>]*data-ratio="${rk}"`).test(htmlSrc)) {
    fail('export', `index.html ratio button ${rk} missing`);
  }
}
if (!htmlSrc.includes('id="quick-ratio-dims"')) fail('export', 'index.html ratio dimension readout missing');

// ---------- 11. Cache-version consistency ----------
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
    keywordStyles: kwStyles.length,
    audioProfiles: uniq((q) => q.theme.audio.profile).length,
    fonts: uniq((q) => q.theme.typography.font).length,
    bands: Object.keys(bandCounts).length,
    layouts: layouts.length,
    frames: frames.length,
    surfaceModes: uniq((q) => q.theme.surfaceMode).length,
    cursors: uniq((q) => q.theme.interaction.cursorMode).length,
    secondaries: secondaries.length,
    enters: enters.length,
    exits: exits.length,
    easings: uniq((q) => q.theme.motion.easing).length
  },
  minContrast: Object.fromEntries(Object.entries(minContrast).map(([k, v]) => [k, Number(v.toFixed(2))])),
  loadedFonts: loadedFonts.size,
  arWithDiacritics,
  exportRatios: Object.keys(EXPECTED_RATIOS).map((k) => ({
    ratio: k,
    width: EXPECTED_RATIOS[k].w,
    height: EXPECTED_RATIOS[k].h,
    default: k === '4:5'
  })),
  assetVersion: versions[0] || null,
  failures,
  advisories
};

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Quote Gatekeeper: ${report.ok ? 'PASS' : 'FAIL'}`);
  console.log(`Quotes ${report.quotes} (ar ${report.ar} / en ${report.en}) | tiers dark ${tierCounts.dark} / mid ${tierCounts.mid} / light ${tierCounts.light} | bands ${report.bands}`);
  console.log(`Coverage: scenes ${report.coverage.scenes}, keyword styles ${report.coverage.keywordStyles}, audio profiles ${report.coverage.audioProfiles}, fonts ${report.coverage.fonts}, layouts ${report.coverage.layouts}, frames ${report.coverage.frames}, surface modes ${report.coverage.surfaceModes}, cursors ${report.coverage.cursors}, secondaries ${report.coverage.secondaries}, enters ${report.coverage.enters}, exits ${report.coverage.exits}, easings ${report.coverage.easings}`);
  console.log(`Fonts loaded ${report.loadedFonts} families | Arabic diacritics preserved in ${report.arWithDiacritics} quotes`);
  console.log(`Min contrast: ink/bg ${report.minContrast.inkBg}, ink/surface ${report.minContrast.inkSurface}, keyword/bg ${report.minContrast.kwBg}, accent/bg ${report.minContrast.accentBg}`);
  console.log(`Export ratios: ${report.exportRatios.map((r) => `${r.ratio} ${r.width}x${r.height}${r.default ? ' (default)' : ''}`).join(' | ')}`);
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
