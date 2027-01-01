# Quote Me

A zero-cost static web app that displays **one deeply profound quote at a time**. Every Reroll transforms the entire experience — palette, typography, keyword emphasis, kinetic entrance, and a procedural canvas background. The v9.2 catalog has 48 quotes (24 Arabic / 24 English) with 48 bespoke visual identities.

## Native bilingual rule (no translations)
- `ALL` (default): mixes authentic Arabic and English quotes at random.
- `AR`: Arabic only, `dir="rtl"`, 24 per-quote Arabic Google Fonts families (Amiri, Cairo, Tajawal, Reem Kufi, …).
- `EN`: English only, `dir="ltr"`, 24 per-quote Latin Google Fonts families (Playfair Display, Cinzel, Space Grotesk, …).
- Quotes are native to their language — never translated between Arabic and English.

## Controls
- **Reroll** button / **Spacebar** / swipe or tap — next quote (Smart Shuffle).
- **Mute** button — toggle procedural Web Audio cues.
- **Save Card** button — export the active quote as a 1080×1350 PNG.

## Smart Shuffle
Seen quote IDs are tracked in `localStorage` per active language pool. No quote repeats until the pool is exhausted, then the seen set resets cleanly.

## Attribution policy
- Real quotes carry their verified author (e.g. المتنبي، أحمد شوقي، Virginia Woolf، William Shakespeare).
- Invented or unattributed lines use `غير معروف` (Arabic) or `Unknown` (English) — no synonym spam.
- Real figures never receive invented quotes.

## Identity system (v9.2)
- 48 surface bands in three tiers (dark 18 / mid 15 / light 15); 48 surface modes (6 families × 8); 48 frames (12 families × 4); 48 layouts; 48 keyword styles; 48 enter + 48 exit animations; 48 cursor modes; 48 secondary actions; 48 audio profiles; 48 unique easings and palettes.
- Typography binds real loaded weights (`--quote-weight`, `--keyword-weight`, `--caps-weight`) with `font-synthesis: none`; single-weight families use only their loaded weight, `en-16` uses Orbitron caps at 800, and `en-01` uses Playfair Display 400 italic with `italic-note`.
- Keyword clip-paint styles `gradient`, `split`, and `cut-duotone` paint the inner `.word` spans with `background-clip: text` and transparent fill.

## Animation integrity
- Scramble pools are strictly per language: Arabic animation uses Arabic letters only; English uses ASCII/Latin only.
- Grapheme wrapping uses `Intl.Segmenter` so Arabic diacritics stay with their base letters (diacritics are preserved in 10 Arabic quotes).
- Every timer, interval, and `requestAnimationFrame` is cancelled on reroll; audio voices stop and leave the active set.
- After any animation the DOM is restored to the clean quote with intact `<span class="keyword">` spans.
- `prefers-reduced-motion` reveals quotes immediately, stops the canvas loop, and mutes audio.

## Quote Gatekeeper (required for every future addition)
Every quote must pass `node gatekeeper.mjs` before it ships. The contract:
- **Meaning:** grounded life/reality truth — no narrow war-boast, no cliché, no repetitive "not X, but Y" filler. Write the 1-line meaning-to-scene rationale in `theme.rationale` first; the scene is built from it.
- **Keyword:** exactly one intentional `<span class="keyword">` per quote. Palette contrast verified (ink/bg and ink/surface >= 4.5, keyword/bg and accent/bg >= 3.0). `gradient`, `split`, and `cut-duotone` keyword styles keep their inner `.word` clipped-paint rule in `styles.css`. Arabic keywords keep their diacritics inside the span.
- **CSS guards:** `.quote-text` and `.quote-text .keyword` keep `hyphens: none`, `-webkit-hyphens: none`, `word-break: normal`, `overflow-wrap: normal`; `.quote-text` keeps `font-synthesis: none`; `.is-overflowing` provides the `overflow-wrap: break-word` fallback and inline `.word` reset.
- **Fonts:** all 48 families are requested from Google Fonts; every quote, keyword, and caps weight/style must be a real loaded face (no synthetic bold or italic).
- **Exclusivity:** the new quote gets a bespoke theme with a unique palette, typography, audio recipe, and scene params. Zero adjacent repeats AND zero cross-language (`ar-k` vs `en-k`) repeats of `surfaceBand`, `surfaceMode`, `frame`, `layout`, `font`, `keywordStyle`, `scene`, enter/exit motion, `cursorMode`, `secondaryAction`, `audio.profile`, and `easing`. Keep the 48-band balance (dark 18 / mid 15 / light 15).
- **Literal hook + numbering sync:** the scene must render the sentence's actual meaning (ledger/scale for debt, branching roots and strata for roots, cut waveform/shutter for silence), not a generic texture. IDs stay in order: `ar-01..ar-24` then `en-01..en-24`.

`node gatekeeper.mjs` exits non-zero on any hard failure and prints advisories for human review (e.g. "not X, but Y" phrasing in existing classical lines). Add `--json` for a machine-readable report.

## Export
`export.js` renders every quote to a 1080×1350 canvas card via `window.__renderCard` / `window.exportCard`, covering all 48 surface modes, band textures, frame families, keyword styles, typography weights, and layouts.

## Run locally
```bash
npx serve .
# or any static server; open index.html
```

## Manual verification checklist
- [ ] Zero console errors on load.
- [ ] `ALL` / `AR` / `EN` switch pools and RTL/LTR layout instantly.
- [ ] 5+ Rerolls change palette, canvas mode, keyword highlights, and reveal animation.
- [ ] No immediate duplicate until pool exhausted.
- [ ] Mute toggle silences audio cues and persists after reload (`qm_muted`).
- [ ] Save Card produces a crisp 1080×1350 PNG with correct direction and emphasis.
- [ ] Reduced-motion mode reveals quotes immediately, stops canvas, and mutes audio.

## Files
`index.html`, `styles.css`, `quotes.js`, `effects.js`, `app.js`, `audio.js`, `export.js`, `gatekeeper.mjs`, `README.md`

## Live URL
https://fangcoding.github.io/qm/
