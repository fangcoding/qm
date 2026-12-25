# Quote Me

A zero-cost static web app that displays **one deeply profound quote at a time**. Every Reroll transforms the entire experience — palette, typography, keyword emphasis, kinetic entrance, and a procedural canvas background.

## Native bilingual rule (no translations)
- `ALL` (default): mixes authentic Arabic and English quotes at random.
- `AR`: Arabic only, `dir="rtl"`, Arabic fonts (Amiri / Cairo / Tajawal).
- `EN`: English only, `dir="ltr"`, English fonts (Cinzel / Playfair Display / Space Grotesk).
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

## Animation integrity
- Scramble pools are strictly per language: Arabic animation uses Arabic letters only; English uses ASCII/Latin only.
- Every timer, interval, and `requestAnimationFrame` is cancelled on reroll.
- After any animation the DOM is restored to the clean quote with intact `<span class="keyword">` spans.

## Quote Gatekeeper (required for every future addition)
Every quote must pass `node gatekeeper.mjs` before it ships. The contract:
- **Meaning:** grounded life/reality truth — no narrow war-boast, no cliché, no repetitive "not X, but Y" filler. Write the 1-line meaning-to-scene rationale in `theme.rationale` first; the scene is built from it.
- **Keyword:** exactly one intentional `<span class="keyword">` per quote. Palette contrast verified (ink/bg and ink/surface >= 4.5, keyword/bg and accent/bg >= 3.0). No vanishing or clipping on inner `.word` spans — `gradient` and `split` keyword styles must keep their clipped-paint rule in `styles.css`. Arabic keywords keep their diacritics inside the span.
- **Exclusivity:** the new quote gets a bespoke theme with a unique palette, typography, audio recipe, and scene params. Zero adjacent repeats AND zero cross-language (`ar-k` vs `en-k`) repeats of `surfaceBand`, `scene`, enter/exit motion, `cursorMode`, or audio profile. Adjacent fonts and frames also differ.
- **Literal hook + numbering sync:** the scene must render the sentence's actual meaning (ledger/scale for debt, branching roots and strata for roots, cut waveform/shutter for silence), not a generic texture. IDs stay in order: `ar-01..ar-24` then `en-01..en-24`. Keep the 16-band x 3 (dark 18 / mid 15 / light 15) balance.

`node gatekeeper.mjs` exits non-zero on any hard failure and prints advisories for human review (e.g. "not X, but Y" phrasing in existing classical lines).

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
- [ ] Mute toggle silences audio cues.
- [ ] Save Card produces a crisp PNG with correct direction and emphasis.
- [ ] Reduced-motion mode disables canvas and animations.

## Files
`index.html`, `styles.css`, `quotes.js`, `effects.js`, `app.js`, `audio.js`, `export.js`, `gatekeeper.mjs`, `README.md`

## Phase 3
Ready for hosting on GitHub Pages / Cloudflare Pages / Vercel (static, no build step).

## Live URL
https://fangcoding.github.io/qm/
