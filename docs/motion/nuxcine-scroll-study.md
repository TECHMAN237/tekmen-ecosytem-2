# Scroll motion study: nuxcine.com → TEKMEN (December 2026)

Inspiration only: no code, assets or text were copied. Observed in headless Chrome at 1440×900, scrolling with real
wheel events in 180 px steps (frames kept outside the repo).

## What nuxcine does

| Moment | Technique |
|---|---|
| **Hero holds** | The hero stays in place while the page scrolls (the "Nous excellons en …" word list keeps cycling, scrubbed with the scroll). |
| **Next section rises as a sheet** | The following section (a dark panel with ~40 px rounded corners) slides up **over** the hero. It starts **tilted** (≈ −5°), **narrower** (scaled down, the hero visible around it) and straightens to 0° and full width as it covers the screen. Scroll-linked (scrubbed), linear progression, smoothed by the browser. |
| **Exit "shrink"** | Further down, a yellow section leaves by insetting from the sides with rounded bottom corners, revealing the dark section underneath. |
| **Text reveals** | Large titles: each word rises from behind a mask, one after another (~70 ms stagger); highlighted words get a background "highlight sweep" (background-size 0 → 100 %). Other titles/images/cards fade-rise when they enter the viewport. |
| **Stack** | Webflow interactions (IX2) for the sheet + GSAP 3 / ScrollTrigger for the highlight sweep and a 3D carousel. Native scrolling (no smooth-scroll library). |

## What TEKMEN does with it

- **Hero → About (home):** on desktop the hero **holds for one screen** (`position: sticky` stage, no DOM pinning) while
  the About section rises over it as a **sheet**: starts rotated −4°, scale 0.9, radius 72 px → straight, full width,
  radius 32 px; the hero content recedes (scale 0.9, opacity 0.25). Phones get a lighter version (no hold, scale 0.95 → 1).
- **Reused twice:** the "One Techman became many" statement (+3°) and the closing call to action (−3°) rise the same way.
- **Words rising from a blur** for titles (already in place, from the XENA statement section).
- **Tools:** GSAP 3 + ScrollTrigger (scrubbed, `gsap.matchMedia` for desktop/mobile) and **Lenis** smooth wheel scrolling,
  both loaded lazily after the first paint (`src/lib/scrollMotion.ts`, `src/components/ScrollMotion.tsx`).
- **Accessibility / performance:** only `transform`, `opacity` and a CSS variable for the radius are animated (GPU, 60 fps);
  everything is disabled with `prefers-reduced-motion`; nested scroll areas (chat, mobile menu, video modal) keep native
  scrolling (`allowNestedScroll` + `data-lenis-prevent`).
