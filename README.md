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
`index.html`, `styles.css`, `quotes.js`, `effects.js`, `app.js`, `audio.js`, `export.js`, `README.md`

## Phase 3
Ready for hosting on GitHub Pages / Cloudflare Pages / Vercel (static, no build step).

## Live URL
https://fangcoding.github.io/qm/
