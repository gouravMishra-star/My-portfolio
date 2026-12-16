# 夜桜の道 · Yozakura no Michi

A Japanese-themed 3D portfolio: **one night, one path**. The whole site is a single continuous WebGL world.
You scroll, a samurai walks (or runs, if you scroll fast) down a moonlit road through five chapters, and the
sky moves from dusk to dawn.

| Chapter | Place | Content |
| --- | --- | --- |
| 壱 Gate | Torii gate, lanterns, lake, hero cherry tree | Hero, ink-particle name |
| 弐 Path | Cherry-blossom tunnel | About |
| 参 Dojo | Bamboo grove | Skills |
| 肆 Shrine | Shrine hall, ema plaques, chochin lanterns | Projects (open in a shoji-door modal) |
| 伍 Dawn | Sunrise bank | Contact (paper-crane form) and the footer |

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview
```

### Make it yours

Everything personal lives in **`src/data/profile.ts`**: name, Japanese name, seal character, tagline, about text,
facts, social links, skills and projects. Replace the placeholder text; no other file needs to change.

Contact form: set `VITE_FORM_ENDPOINT` (for example a Formspree URL) in `.env.local` and the crane form POSTs there.
Without it, the form opens the visitor's mail app (`mailto:`).

## What is in the box

- **Stack**: Vite, React 19, TypeScript, three.js, React Three Fiber, drei, postprocessing, GSAP ScrollTrigger, Lenis, zustand.
- **One world, one camera**: scroll progress drives a spline path, the samurai follower, the camera shots, the palette
  (dusk, night, pre-dawn, dawn), the music mix and the lantern lighting.
- **GPU everything**: sakura petals (vertex-shader flutter, pointer swirl, click gusts, samurai wake), billboard blossoms,
  instanced bamboo and grass with wind, one reflective water mesh with ripple overlay, lanterns that light as you approach.
- **Themes**: Night (default), Dawn, and Sumi-e (a custom post-processing pass turns the world into ink wash and keeps only the vermilion).
- **Details**: ensō loader, brush-trail cursor, hanko seals, kintsugi dividers, ema plaques, shoji modal, origami-crane form,
  parallax SVG footer with a koi water band.
- **Audio** (opt-in, never autoplays): shakuhachi and koto beds crossfade per chapter, katana-swish UI sounds.
- **Adaptive quality**: `PerformanceMonitor` steps between high, medium and low tiers (petal count, grass, bamboo, shadows,
  reflections, bloom, depth of field, MSAA, DPR). Phones start on medium or low.
- **Fallbacks**: no WebGL gives a CSS night scene with falling petals; `prefers-reduced-motion` calms the world,
  disables smooth scroll, the ink animation, the cursor trail and pointer effects.

## Assets and pipeline

Raw downloads are **not** committed (`assets-src/` is git-ignored). Only the optimised outputs live in `public/`.

```bash
npm run inspect:glb -- public/models/samurai.glb   # triangles, skin, clips, textures
npm run assets:samurai   # assets-src/models/samurai-rigged.glb -> public/models/samurai.glb
npm run assets:audio     # assets-src/audio-*/ -> public/audio/*.mp3 (needs ffmpeg)
```

The samurai pipeline (glTF-Transform): weld, simplify to about 52k triangles while keeping the skin, dedupe, prune,
WebP textures at 2048, quantise and meshopt-compress. 295k triangles and tens of MB become **2.6 MB**.
The model only ships `walk` and `run`; standing, breathing and head-look are procedural, and there is deliberately
no sword animation.

## Credits and licences

- **Samurai model**: Grab3D, CC0 (public domain). Credit is a courtesy, not a requirement.
- **Music and sound effects** (shakuhachi, koto, katana swish, sword whoosh): licensed through Envato Elements.
  The originals are kept out of this repository. Check your Envato licence before making the repository public:
  it covers use inside your site, not redistribution of the raw files. Remove `public/audio` from a public repo
  if you are unsure.
- **Footer concept**: layered silhouette landscape and koi water inspired by
  [Mully7773/Shin-Portfolio](https://github.com/Mully7773/Shin-Portfolio) (MIT). The SVG artwork here is generated in code
  and is original; if you copy artwork from that repository, keep its MIT notice.
- **Petal concept**: inspired by the "Moonlit Petals" component on originkit.dev. The implementation is original.
- **Fonts** (via Fontsource, OFL): Shippori Mincho, Yuji Syuku, Zen Antique, Zen Kaku Gothic New.
- **Libraries**: three, @react-three/fiber, @react-three/drei, @react-three/postprocessing, postprocessing, GSAP, Lenis, zustand (all MIT).

## Performance notes

Measured on the production build with Lighthouse in a **software-GL** headless Chrome (no GPU), which is the worst case
for a WebGL page:

| Category | Score |
| --- | --- |
| Accessibility | 97 |
| Best practices | 100 |
| SEO | 100 |
| Performance (software GL) | about 57 |

First contentful paint is about 2.2 s. Performance is dominated by main-thread time spent emulating the GPU; on real
hardware the scene runs at the display refresh rate on the high tier. Bundle: about 1 MB of JS gzipped to roughly 490 kB
(the 3D code is a lazy chunk, so the loader paints first), 2.6 MB model, about 3.6 MB of audio that is only fetched after the user opts in to sound. Japanese webfont CSS is loaded after first paint.

Tips if you want it lighter: lower `TIERS.high` in `src/lib/quality.ts`, set `blossomsPerTip`, or remove `DepthOfField`.

## Deploy

It is a static site (`dist/`). `vercel.json` is included (SPA fallback and long-lived caching for hashed assets).
Netlify and Cloudflare Pages work with `npm run build` and the `dist` directory. For a sub-path deployment set
`base` in `vite.config.ts`; the audio and model URLs follow `import.meta.env.BASE_URL`.

## Project map

```
src/
  data/profile.ts      all content
  lib/                 path/terrain maths, palette timeline, quality tiers, audio engine, scroll (Lenis + GSAP)
  state/               zustand UI store, hot per-frame `world` state
  three/               every 3D piece (Sky, Terrain, Water, Sakura, Petals, Bamboo, Grass, Samurai, CameraRig, PostFX ...)
  ui/                  HTML layer (sections, nav, loader, footer, modal, cursor ...)
  styles/              tokens (themes), global, ui
scripts/               asset pipeline
```
