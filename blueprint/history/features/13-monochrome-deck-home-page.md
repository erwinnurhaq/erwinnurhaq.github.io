# Feature: Monochrome deck home page

**From build-plan:** feature 13
**Build attempt:** 1
**Status:** verified
**Branch:** `feature/mono-deck-home`

## Goal

Replace the scrolling Animus console home page with a light, monochrome,
full-viewport deck: six scenes switched without page scroll on desktop, a canvas
dot-field behind everything, and fluid motion — while mobile, no-JS, and
reduced-motion visitors keep a normal scrolling document.

## In scope

### Deck mode (progressive enhancement)

- `public/home.js` adds `is-deck` to `<html>` only when JS ran, the pointer is fine
  or the viewport is at least 1024 wide, `innerWidth >= 1024`, `innerHeight >= 700`,
  and `prefers-reduced-motion` is not `reduce`. Everything else is flow mode.
- Deck mode makes the page `height: 100dvh; overflow: hidden`; the topbar becomes a
  transparent fixed overlay, scenes become absolutely positioned layers, and only
  the active scene is visible (`opacity: 1`, `visibility: visible`). Inactive scenes
  are `inert`.
- Flow mode (mobile, no JS, reduced motion) is a normal scrolling document: scenes
  stacked, ghost numerals reduced to small mono labels, meta lists below content,
  deckbar and frame hidden.

### Scenes

- Six `<section class="scene">` blocks: `identity`, `principles`, `work`,
  `process`, `writing`, `contact`, each with a ghost numeral (`01`–`06`), a
  `.scene-body` carrying the existing copy verbatim, and an `aria-hidden`
  `.scene-meta` spec sheet.
- Scene 01 keeps the `h1`, the status kicker, and the sub line; the old sequence
  menu and telemetry preview panels are removed (the deck menu replaces them).
- Featured work, latest posts, contact links, the `copy-email` button, and its
  sign-off are unchanged in wording and destination.

### Chrome and motion

- `.frame`: 1px inset hairline, four corner ticks, two vertical rules (62% and the
  right edge) that draw in on load.
- `.scenemenu`: fixed row under the topbar with six `data-goto` buttons
  (`01 IDENTITY` … `06 CONTACT`), `aria-current` on the active one, and a sliding
  1px `scenemenu-mark` positioned from `offsetLeft`/`offsetWidth`.
- `.deckbar`: decorative tick spans, `NN / 06` readout, and a key-hint line.
- Scene change (~700ms): outgoing body blurs and lifts, incoming children stagger
  in, the ghost numeral swaps like an odometer, and a 1px `.wipe` hairline sweeps
  the viewport. Headings split into per-character spans for the first entry
  (`aria-label` keeps the text readable).
- Custom cursor ring on fine pointers (`lerp 0.18`), growing over links/buttons.
- Navigation: wheel (40px threshold, coalesced), `ArrowUp/Down/Left/Right`,
  `PageUp/Down`, `Space`, `Home`, `End`, digits `1`–`6`, scenemenu clicks, and
  `#hash` deep links via `history.replaceState`.
- `.site-footer` is hidden in deck mode except on `body[data-scene="6"]`.

### Canvas field

- `public/home.js` draws a monochrome perspective dot plane: ~3200 grid points,
  sine-fbm height field plus a travelling wave, per-scene parameter sets morphed by
  lerp (calm field, machined mat, restless swell, directional flow, quantised rows,
  radial funnel), pointer parallax, and up to four decaying ripples.
- Dots are drawn in six alpha buckets (one `fill` per bucket), size clamped
  0.8–2.1 CSS px, ink read from `--ink` and re-read when `data-theme` changes.
  Backing store is capped by a 3,000,000-pixel budget; DPR capped at 2; density
  halves once if the 45-frame average exceeds 22ms. The loop stops when the tab is
  hidden or deck mode turns off.

### Theme and type

- Home-only greyscale tokens (`--paper #f1f1ef` / `--ink #0d0d0d` light,
  `#0b0b0b` / `#f2f2f0` dark, `--accent: var(--ink)`). Contrast verified:
  light ink 17.19:1, muted 4.79:1; dark 17.56:1 and 5.69:1.
- Geist Sans and Geist Mono added as self-hosted variable woff2 files under
  `public/fonts/` (OFL.txt included) and set as `--sans`/`--mono` site-wide; the
  sans face is preloaded on the home page and the footer reads
  `Set in Geist. Built with Astro.`
- `public/theme-boot.js` now defaults to light when nothing is stored; stored
  `theme` values still win, and the toggle still switches monochrome light/dark.

## Out of scope

- Inner pages keep their existing layout and accent tokens.
- No new dependencies, no framework, no inline scripts.

## Verification

- `bun run build` passes; `dist/index.html` has no inline script bodies and no
  `on*` handlers; `/home.js` loads on the home route only.
- Playwright: 58/58 checks — deck mode at 1440x900, 1024x700, 1280x720,
  1920x1080; all six scenes active with no overflow; canvas painted; scene menu,
  cursor, keyboard, wheel, and `#work` deep link; mobile 390 flow mode without
  horizontal scroll; no-JS flow layout; reduced-motion flow mode; inner pages
  error-free.
- Headless frame rate (software rasteriser, worst case): 60 fps at 1440x900 @1x,
  ~31 fps at 1920x1080 @2x; canvas draw calls are the whole cost.
