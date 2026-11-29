# LUNEVAR — project rules

LUNEVAR is a **fictional** premium sparkling botanical drink. This site is a demo only: no real products, no real payments. See `ASSETS.md` for the full asset list.

## Goal

A scroll-driven drink-brand site that feels like a top agency launch campaign: sensory, cinematic, every scroll does something.

## Stack

- Vite, React, TypeScript.
- `gsap` with `ScrollTrigger` for all scroll and timeline motion.
- `lenis` for smooth scroll. Lenis drives the GSAP ticker (`gsap.ticker.add` → `lenis.raf`, `gsap.ticker.lagSmoothing(0)`, `lenis.on('scroll', ScrollTrigger.update)`).
- **Never** use CSS `scroll-behavior: smooth`.
- `three` + `@react-three/fiber` + `@react-three/drei` **only where WebGL is needed** (image shaders, bubbles, particles). Everything else is DOM + GSAP.
- **Pin exact versions**: no `^` or `~` in `package.json` (install with `npm install --save-exact`). Commit the lockfile.

## Assets

- Use **only** the files in `/public/assets` plus things drawn in code (SVG, canvas, shaders, CSS).
- No stock photos, no external media, no CDN-loaded files of any kind (scripts, fonts, images, video, models).
- Fonts are self-hosted via `@fontsource` packages.
- Photos: `public/assets/photos/bottle-<flavour>.webp` (bottle centred on black) and `world-<flavour>.webp` (bottle on the right, empty dark space on the left for headlines). Each has a `-m.webp` 1200 px version for phones.
- Cutouts: `public/assets/cutouts/*.webp`, transparent, max 1000 px — use them as floating ingredient layers.

## Look

Each flavour owns a colour world:

| Flavour | Key | Mood | Accent | Background |
|---|---|---|---|---|
| Blood Orange & Rosemary | `blood-orange` | Dusk | `#C8452C` amber-red | `#120806` |
| Yuzu & Elderflower | `yuzu` | Dawn | `#E9B949` gold | `#14110A` |
| Black Cherry & Cacao | `black-cherry` | Midnight | `#8E1730` ruby | `#0C0508` |
| Cucumber & Wild Mint | `cucumber` | Night garden | `#8FBF9A` green | `#07100B` |

Neutrals: `#0A0A0A` (ink) and `#F4EFE6` (paper).

Define these once as CSS custom properties / a TS token map; never hard-code hex values in components.

**Type**
- **Bodoni Moda** for huge display headlines (italic allowed).
- **Manrope** for UI and body.
- Small uppercase labels with wide letter-spacing.

**Layout**
- Big confident type, asymmetric layouts, generous space.
- One idea per screen.
- Max **10 words per headline**.

## Motion

- Fluid and tactile: things float, drift, pour and fizz.
- Eases: `power3` or `expo` families only. **No bounce, no elastic, no back.**
- Text reveals line by line behind masks (each line in an `overflow: hidden` wrapper, translating up from below).
- Colour changes are smooth washes (interpolated/cross-faded over scroll), **never hard cuts**.
- **The bottle is always the hero; text never covers it.** Check text and bottle bounding boxes at every breakpoint.

## Honesty

The footer **and** the checkout must both show exactly:

> Fictional brand - demo only, no real products or payments. Imagery generated with Google Gemini.

Checkout never collects real card details or sends data anywhere.

## Performance

- Images lazy-loaded (`loading="lazy"`, `decoding="async"`) except the first-screen hero.
- Use the `-m.webp` versions on phones (`<picture>`/`srcset` or a media-query switch).
- WebGL canvas paused when off-screen (IntersectionObserver → `frameloop="never"` / `"demand"`).
- `dpr` capped at 1.5 on phones.
- No post-processing on phones.
- Respect `prefers-reduced-motion`: no smooth-scroll hijack, no parallax/scrub, no particle motion; content shown in its final state with simple fades at most.

## Verification (after every visual change)

1. Run the site and screenshot at **1440x900** and **390x844** (Playwright is pre-installed; `chromium.launch()` needs no options).
2. Describe what you see.
3. List 3 things a senior art director would criticise.
4. Fix the top one.
5. Commit and push so the Vercel preview updates.
