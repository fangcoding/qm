# Quote Me

A zero-cost static web app that displays **one deeply profound quote at a time**. Every Reroll transforms the entire experience — palette, typography, keyword emphasis, kinetic entrance, and a procedural canvas background. The v9.3 app keeps the frozen catalog of 48 quotes (24 Arabic / 24 English) with 48 bespoke visual identities.

## Native bilingual rule (no translations)
- `ALL` (default): mixes authentic Arabic and English quotes at random.
- `AR`: Arabic only, `dir="rtl"`, 24 per-quote Arabic Google Fonts families (Amiri, Cairo, Tajawal, Reem Kufi, …).
- `EN`: English only, `dir="ltr"`, 24 per-quote Latin Google Fonts families (Playfair Display, Cinzel, Space Grotesk, …).
- Quotes are native to their language — never translated between Arabic and English.

## Controls
- **Reroll** button / **Spacebar** / swipe or tap — next quote (Smart Shuffle).
- **Filter bar** — `ALL` / `AR` / `EN` / `SAVED`; all pools use Smart Shuffle.
- **Bookmark** button — toggle the current quote in local bookmarks (`localStorage` key `qm_saved_v1`); the `SAVED` filter only shows bookmarked quotes.
- **Mute** button — toggle procedural Web Audio cues.
- **Export Card** button (or `S`) — export the active quote as a PNG in the selected aspect ratio (`4:5` Post default, `9:16` Story, `1:1` Square).

## Deep links
The current quote is mirrored to the URL as `?q=<id>` via `history.replaceState` (no extra history entries, other query params and hash preserved). Loading a valid `?q=` renders that quote immediately; an unknown ID falls back to a valid quote and rewrites the URL to its canonical ID. `popstate` follows valid history entries and keeps the current valid quote while canonicalizing unknown ones.

## Keyboard shortcuts & quick controls
- `Space` — reroll quote. `M` — toggle mute (`qm_muted` persists). `S` — export the current quote card. `F` — toggle bookmark (`qm_saved_v1`).
- `?` — open or close the quick-controls popover; `Escape` closes it.
- All shortcuts are ignored in typing contexts (`input`, `textarea`, `select`, `contentEditable`), during IME composition, and with Ctrl/Alt/Meta held; `Space`/`M`/`S`/`F` also ignore Shift so capitals never trigger them.
- The `?` button in the top HUD opens the same popover/drawer, exposing the active filter, bookmark state, audio state, reduced-motion status, quick toggles, and the shortcut list. On narrow screens it becomes a compact bottom sheet sized for 390×844 mobile.

## Smart Shuffle
Seen quote IDs are tracked in `localStorage` per active language pool. No quote repeats until the pool is exhausted, then the seen set resets cleanly.

## Attribution policy
- Real quotes carry their verified author (e.g. المتنبي، أحمد شوقي، Virginia Woolf، William Shakespeare).
- Invented or unattributed lines use `غير معروف` (Arabic) or `Unknown` (English) — no synonym spam.
- Real figures never receive invented quotes.

## Identity system
- 48 surface bands in three tiers (dark 18 / mid 15 / light 15); 48 surface modes (6 families × 8); 48 frames (12 families × 4); 48 layouts; 48 keyword styles; 48 enter + 48 exit animations; 48 cursor modes; 48 secondary actions; 48 audio profiles; 48 unique easings and palettes.
- Typography binds real loaded weights (`--quote-weight`, `--keyword-weight`, `--caps-weight`) with `font-synthesis: none`; single-weight families use only their loaded weight, `en-16` uses Orbitron caps at 800, and `en-01` uses Playfair Display 400 italic with `italic-note`.
- Keyword clip-paint styles `gradient`, `split`, and `cut-duotone` paint the inner `.word` spans with `background-clip: text` and transparent fill.

## Animation integrity
- Scramble pools are strictly per language: Arabic animation uses Arabic letters only; English uses ASCII/Latin only.
- Grapheme wrapping uses `Intl.Segmenter` so Arabic diacritics stay with their base letters (diacritics are preserved in 10 Arabic quotes).
- Every timer, interval, and `requestAnimationFrame` is cancelled on reroll; audio voices stop and leave the active set.
- After any animation the DOM is restored to the clean quote with intact `<span class="keyword">` spans.
- `prefers-reduced-motion` reveals quotes immediately (rerolls swap with no exit/enter choreography or transition timers), stops the canvas loop, and mutes audio.

## Quote Gatekeeper (required for every future addition)
Every quote must pass `node gatekeeper.mjs` before it ships. The contract:
- **Meaning:** grounded life/reality truth — no narrow war-boast, no cliché, no repetitive "not X, but Y" filler. Write the 1-line meaning-to-scene rationale in `theme.rationale` first; the scene is built from it.
- **Keyword:** exactly one intentional `<span class="keyword">` per quote. Palette contrast verified (ink/bg and ink/surface >= 4.5, keyword/bg and accent/bg >= 3.0). `gradient`, `split`, and `cut-duotone` keyword styles keep their inner `.word` clipped-paint rule in `styles.css`. Arabic keywords keep their diacritics inside the span.
- **CSS guards:** `.quote-text` and `.quote-text .keyword` keep `hyphens: none`, `-webkit-hyphens: none`, `word-break: normal`, `overflow-wrap: normal`; `.quote-text` keeps `font-synthesis: none`; `.is-overflowing` provides the `overflow-wrap: break-word` fallback and inline `.word` reset.
- **Fonts:** all 48 families are requested from Google Fonts; every quote, keyword, and caps weight/style must be a real loaded face (no synthetic bold or italic).
- **Export:** all three ratios (`4:5` 1080×1350 default, `9:16` 1080×1920, `1:1` 1080×1080) must be defined with valid block/meta/footer bounds, the ratio selector must be wired and persisted (`qm_export_ratio_v1`), and the default must stay `4:5`.
- **Exclusivity:** the new quote gets a bespoke theme with a unique palette, typography, audio recipe, and scene params. Zero adjacent repeats AND zero cross-language (`ar-k` vs `en-k`) repeats of `surfaceBand`, `surfaceMode`, `frame`, `layout`, `font`, `keywordStyle`, `scene`, enter/exit motion, `cursorMode`, `secondaryAction`, `audio.profile`, and `easing`. Keep the 48-band balance (dark 18 / mid 15 / light 15).
- **Literal hook + numbering sync:** the scene must render the sentence's actual meaning (ledger/scale for debt, branching roots and strata for roots, cut waveform/shutter for silence), not a generic texture. IDs stay in order: `ar-01..ar-24` then `en-01..en-24`.

`node gatekeeper.mjs` exits non-zero on any hard failure and prints advisories for human review (e.g. "not X, but Y" phrasing in existing classical lines). Add `--json` for a machine-readable report.

## Export (multi-ratio PNG)
- **4:5 Post** — `1080×1350` (default).
- **9:16 Story** — `1080×1920`.
- **1:1 Square** — `1080×1080`.
- Choose the ratio in the quick-controls popover (`4:5` / `9:16` / `1:1`). The selection persists in `localStorage` under `qm_export_ratio_v1`; both the HUD export button and the `S` shortcut use the selected ratio. Filenames include the ratio: `quote-<id>-<4x5|9x16|1x1>.png`.
- `export.js` exposes `window.EXPORT_RATIOS`, `window.DEFAULT_EXPORT_RATIO`, `window.normalizeExportRatio`, `window.__renderCard(quote, ratio)` and `window.exportCard(quote, ratio)`.
- Each ratio scales typography, margins, frames, band motifs, meta, and footer from its canvas dimensions while keeping all 48 surface modes, band textures, frame families, keyword styles, typography weights, RTL shaping, and Arabic diacritics intact. `window.__renderCard` attaches audit metadata to `canvas._qmMeta` (ratio, dimensions, font size, line count, overflow flags, diacritic counts).
- `renderCard` waits for both the quote face and its loaded meta weight via `document.fonts.load`, so exported cards never request synthetic bold or italic faces.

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
- [ ] Export Card (`S`) produces crisp non-blank PNGs at 1080×1350 (4:5), 1080×1920 (9:16), and 1080×1080 (1:1) with correct direction, emphasis, and real loaded weights.
- [ ] Ratio selection persists across reloads via `qm_export_ratio_v1` and updates the export button/shortcut.
- [ ] Reduced-motion mode reveals quotes immediately, stops canvas, and mutes audio.

## Files
`index.html`, `styles.css`, `quotes.js`, `effects.js`, `app.js`, `audio.js`, `export.js`, `gatekeeper.mjs`, `README.md`

## Live URL
https://fangcoding.github.io/qm/
