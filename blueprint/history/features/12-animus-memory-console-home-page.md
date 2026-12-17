# Feature: Animus memory console home page

**From build-plan:** feature 12
**Build attempt:** 1
**Status:** verified
**Branch:** `feature/animus-memory-console-home-page`

## Goal

Redesign the home page as an Animus-style game-menu memory console: a full-viewport HUD hero with a six-entry memory-sequence menu and a live telemetry preview panel, followed by memory-block sections. All visuals are CSS-only, behavior stays in the existing external script, and inner pages keep their current look and content.

## In scope

### Hero console (>=861px)

- Full viewport height, using `min-height: calc(100dvh - 62px)` below the 62px sticky topbar. Two columns at roughly `5fr` left and `7fr` right, vertically centred, inside the existing `.main-container`.
- Console frame with corner ticks and a static scanline overlay (`repeating-linear-gradient`), both decorative and `aria-hidden="true"`.
- Header row in small uppercase mono: left text `ANIMUS // MEMORY SESSION`, right readout `SYNC ##%` where `##` is a two-digit percentage from `00` to `100` that tracks scroll position using the same progress fraction as `.progress`.
- Left column order: existing status kicker, existing `h1` headline copy, existing `sub` copy, sequence menu, key hint row `↑ ↓ SELECT · ENTER OPEN · 1-6 JUMP`. The old index card, CTA row, and micro row leave the home hero.
- Sequence menu is a vertical list of 6 anchor links. Each row shows a number and an uppercase mono label in this exact order and linking to these ids:
  1. `01 IDENTITY` -> `#identity` (the hero console itself carries `id="identity"`)
  2. `02 PRINCIPLES` -> `#principles`
  3. `03 SELECTED WORK` -> `#work`
  4. `04 PROCESS` -> `#process`
  5. `05 WRITING` -> `#writing`
  6. `06 CONTACT` -> `#contact`
- Selected row shows an accent left bar, a `▸` caret, accent text, and a subtle glow. Selection follows focus, click, and `pointerenter` on fine pointers only. ArrowUp and ArrowDown move focus between menu links while focus is inside the menu. Digit keys 1 to 6 select and activate the matching entry, only when focus is inside the menu. No global key capture and no hover selection on touch.
- Right column is a memory preview panel in a bracketed frame with a scanline overlay. One panel exists per sequence; only the panel for the current selection is visible and the others carry the `hidden` attribute. Panels are static build-time telemetry from real site data:
  - 01 IDENTITY: name, base, stack, status from existing home facts.
  - 02 PRINCIPLES: the three existing principle note titles and a short flavor caption.
  - 03 SELECTED WORK: featured project titles with stack from `featuredProjects`.
  - 04 PROCESS: short flavor caption and facts already stated in the process prose.
  - 05 WRITING: latest post titles with dates from `latestPosts`.
  - 06 CONTACT: `mail@erwww.in` plus the GitHub and LinkedIn links as plain text.
- The whole preview area is `aria-hidden="true"` and contains no links, buttons, inputs, or anything focusable. Every fact shown there also appears in the sections below. New preview text is limited to telemetry labels and short flavor captions with no new claims.
- On selection change, play a roughly 250ms CSS-only desync sweep on the preview panel (scanline shift plus slight translate jitter). It causes no layout shift and is skipped entirely under `prefers-reduced-motion: reduce`.

### Memory blocks below the console

- Keep all existing content and its copy word for word: the three principles notes, the featured-work ledger, the process prose, the writing list, and the contact block including its `copy-email` button and sign-off.
- Restyle each section as a memory block with a block header, the existing `h2`, the existing support line where one exists, and corner ticks. The block header carries a mono label `SEQ 02` through `SEQ 06` matching the menu numbering. Section numbers shift from `01` to `05` over to `02` to `06` so they line up with the menu.
- Contact keeps its `Say hello.` wording and its existing content; its header uses `SEQ 06` instead of the old `05` prefix.
- Add ids: `identity` on the hero console, and `principles`, `work`, `process`, `writing` on the four sections; `contact` already exists.
- Keep the ticker marquee as a restyled data stream: it stays `aria-hidden="true"`, matches the console styling, and does not animate under reduced motion.

### Tokens and styling

- Keep the existing warm monochrome base and both themes (`:root` dark and `[data-theme="light"]`). Add these accent tokens:

| Token | Dark (`:root`) | Light (`[data-theme="light"]`) |
| --- | --- | --- |
| `--accent` | `#8be9ff` | `#0a6b82` |
| `--accent-soft` | `rgba(139, 233, 255, 0.12)` | `rgba(10, 107, 130, 0.10)` |
| `--on-accent` | `#121211` | `#faf9f6` |

- Accent-coloured text must reach at least 4.5:1 contrast in both themes. Computed WCAG contrast ratios for these token values:
  - Dark `--accent` `#8be9ff` on `--paper` `#121211`: 13.56:1.
  - Dark `--accent` `#8be9ff` on `--card` `#191918`: 12.73:1.
  - Dark `--accent` `#8be9ff` on `--wash` `#1c1c1a`: 12.35:1.
  - Dark `--accent` `#8be9ff` on 12% accent-soft blended over `--card` (`#273234`): 9.55:1.
  - Dark `--accent` `#8be9ff` on 12% accent-soft blended over `--paper` (`#212c2e`): 10.38:1.
  - Dark `--on-accent` `#121211` on `--accent` `#8be9ff`: 13.56:1.
  - Light `--accent` `#0a6b82` on `--paper` `#faf9f6`: 5.80:1.
  - Light `--accent` `#0a6b82` on `--card` `#ffffff`: 6.11:1.
  - Light `--accent` `#0a6b82` on `--wash` `#efede7`: 5.22:1.
  - Light `--accent` `#0a6b82` on 10% accent-soft blended over `--card` (`#e7f0f3`): 5.28:1.
  - Light `--accent` `#0a6b82` on 10% accent-soft blended over `--paper` (`#e2ebea`): 5.03:1.
  - Light `--on-accent` `#faf9f6` on `--accent` `#0a6b82`: 5.80:1.
- System font stacks only. All visuals are CSS: gradients, borders, `clip-path`, pseudo-elements. No images, no SVG sprite, no new binary assets, no webfonts, no new dependencies.
- Home-only styling is scoped with `body[data-page="home"]` for shared elements (`.progress`, and `.topbar` only if touched) or with new home-only class names. Do not edit rules used by inner pages, including `.page-head`, `.facts`, `.markdown-body`, `.post-item`, `.post-title`, `.post-excerpt`, `.year-heading`, `.month-heading`, `.date`, `.post-navigation`, `.back-navigation`, `.live-row`, plus shared rules already used elsewhere: `.ledger`, `.ledger-head`, `.text-link`, `.btn`, `.btn-solid`, `.btn-ghost`, `.cta-row`, `.reveal`, and `.skip-link`.

### Constraints

- CSP blocks inline scripts: all behavior goes into the existing external `public/main.js`, all styling into `src/styles/global.css`. No new JS files and no inline `<script>` or `on*` handlers.
- Existing `main.js` behaviors keep working: `#theme-toggle`, `#clock`, `#progress`, `#copy-email`, and `.reveal`. Remove the `#index-card` tilt behavior because the card is gone; do not leave dead code.
- No new dependencies, framework, build config, or CI config changes. Do not change `Layout.astro` meta, SEO, or JSON-LD output.
- No-JS: all content is visible and readable, anchors work, the first preview panel is visible, and the reveal animation hides nothing.
- `prefers-reduced-motion: reduce`: no animations or transitions, no desync, no scanline motion, and the hero is not clipped.
- Mobile (`max-width: 860px`): the console collapses to one column, the preview panel is hidden, menu rows go full width, header and key hints stay compact, and there is no horizontal scroll at 360px.
- Keyboard: all 6 links are Tab-reachable with a visible focus ring in both themes; ArrowUp and ArrowDown move focus between them.
- Copy: no new product claims and no invented facts. Existing first-person copy stays word for word. Only HUD labels, key hints, telemetry labels, and short captions are new text. Newly written text uses no em dash (U+2014), no en dash, and no ellipsis character; use hyphens or rephrase. Existing copied copy keeps its original text and punctuation unchanged.

## Out of scope

- Changes to inner pages (`/blog/`, `/projects/`, project case notes, post pages, 404) or their CSS selectors.
- Changes to content collections, schemas, routes, feeds, SEO metadata, JSON-LD, favicon, OG image, or deployment config.
- New dependencies, frameworks, test runners, browser runners, or new JS files.
- New product claims, new portfolio sections, or rewording of existing copy.
- Any client-side data fetching or persisted state for the console.

## Build loop

Follow `workflow.stepReview: "feature"` from `blueprint/config.json`: implement all steps, then present one review packet for the whole feature. `workflow.checkpointCommits` is `"disabled"`, so do not offer or create checkpoint commits during implementation. Do not commit until `/complete` creates the final feature commit. Each step must leave the project working, and progress is recorded by checking boxes below.

## Build steps

- [x] **Step 1 - Add accent tokens and home scope guard** - In `src/styles/global.css`, add `--accent`, `--accent-soft`, and `--on-accent` to `:root` (dark) and `[data-theme="light"]` with the exact token values above, keeping all existing tokens unchanged. *Done when:* both theme blocks contain the exact token values, existing tokens still match their previous values, no other rules changed, and `bun run build` succeeds.
- [x] **Step 2 - Add section ids and SEQ headers with content preserved** - In `src/pages/index.astro`, add `id="principles"`, `id="work"`, `id="process"`, and `id="writing"` to the matching sections (`contact` already has its id). Replace the old `01` to `05` section-number treatment with memory-block headers carrying `SEQ 02`, `SEQ 03`, `SEQ 04`, `SEQ 05`, and `SEQ 06`, keeping the existing `h2` and existing support line where present. Contact uses `SEQ 06` while keeping `Say hello.` and all existing contact content. Wrap blocks in home-only memory-block classes as needed without changing any existing copy, links, or list content. *Done when:* `bun run build` succeeds; `dist/index.html` contains ids `principles`, `work`, `process`, `writing`, and `contact`, plus the labels `SEQ 02`, `SEQ 03`, `SEQ 04`, `SEQ 05`, and `SEQ 06`; a diff of the existing principles, work, process, writing, and contact text nodes shows no wording changes; old `01` to `05` section prefixes are gone from home block headers.
- [x] **Step 3 - Replace the hero with console markup, menu, and telemetry preview** - In `src/pages/index.astro`, replace the home hero and index card with a console section carrying `id="identity"`. Add the `aria-hidden="true"` decorative frame pieces (corner ticks and scanline overlay), the header row with `ANIMUS // MEMORY SESSION` and `SYNC 00%` (readout placeholder), the left column with existing kicker, `h1`, and `sub` copy unchanged, the six-link sequence menu in the exact order and hrefs above with the first row selected by default, and the key hint row `↑ ↓ SELECT · ENTER OPEN · 1-6 JUMP`. Add the right preview area with `aria-hidden="true"`, a bracketed frame and scanline overlay, and one panel per sequence. Render panels from `featuredProjects` and `latestPosts` plus existing site facts as listed under In scope; keep no links, buttons, or focusable elements inside the preview. Panel 1 must be visible by default and panels 2 to 6 must carry `hidden`. Remove the old card, CTA row, and micro row from the home hero. *Done when:* `bun run build` succeeds; `dist/index.html` contains `id="identity"`, both exact HUD labels, all six `NN LABEL` rows with hrefs `#identity`, `#principles`, `#work`, `#process`, `#writing`, `#contact`, and the exact key hint row; the preview area has `aria-hidden="true"`, one visible panel and five `hidden` panels, contains no `<a>`, `<button>`, `<input>`, `<select>`, `<textarea>` or `tabindex`, and includes each featured project title plus stack and each latest post title plus date; no `#index-card` or old CTA markup remains in `dist/index.html`; kicker, `h1`, and `sub` text is unchanged.
- [x] **Step 4 - Style the console, preview, and responsive behavior** - Add home-scoped CSS in `src/styles/global.css` for the hero console `>=861px`: two-column grid roughly `5fr` and `7fr`, full-viewport `min-height: calc(100dvh - 62px)` with vertical centering, corner ticks, static scanline overlay, uppercase mono header, sequence menu rows, selected row accent left bar, `▸` caret, accent text, subtle glow, bracketed preview frame with scanline overlay, hidden-panel handling, and a roughly 250ms desync keyframe animation using only transform and background position (or pseudo-element transform) on the preview so there is no layout shift. Use accent tokens for accent text and verify every text pairing matches the recorded contrast values or is at least 4.5:1. Add `@media (max-width: 860px)` rules for single-column console, hidden preview, full-width menu rows, compact header and key hints, and wrapping or truncation so nothing overflows at 360px. Add `@media (prefers-reduced-motion: reduce)` rules disabling console animations and transitions, the desync animation, and scanline motion. *Done when:* `bun run build` succeeds; CSS contains the two-column home grid, the viewport height rule, scanline gradients, corner ticks, selected-row accent styles, desync keyframes around 250ms, the 860px mobile rules hiding the preview, and reduced-motion rules disabling animation and transition; all new selectors are scoped to home-only classes or `body[data-page="home"]`; no images, SVG sprites, webfonts, or new binary assets were added; no inner-page selector listed in In scope was edited.
- [x] **Step 5 - Style memory blocks and clean dead home CSS** - Restyle the principles notes, featured-work ledger, process prose, writing list, contact block, and ticker as memory blocks or data stream using home-scoped or home-only selectors. Add corner ticks to memory blocks, keep the existing block header structure readable in both themes, and keep the ticker `aria-hidden="true"` with no animation under reduced motion. Remove obsolete home-only rules for the removed index card (`.index-card`, `.card-*`, `.hand`, `.card-scribble`, `.card-wrap`) and any other home-only rules that no longer match markup. Do not remove or edit shared rules used by inner pages (`.ledger`, `.ledger-head`, `.text-link`, `.btn`, `.btn-solid`, `.btn-ghost`, `.cta-row`, `.reveal`). *Done when:* `bun run build` succeeds; home sections show the `SEQ` headers and corner ticks from scoped CSS; no obsolete index-card selectors remain; `dist/404.html` still uses `.cta-row` and `.btn` classes; `dist/projects/index.html` still contains `.ledger` and `.ledger-head`; `dist/blog/index.html` still contains `.post-item`, `.post-title`, `.post-excerpt`, `.year-heading`, `.month-heading`, and `.date`; a post page still contains `.markdown-body` and `.post-navigation`; a project page still contains `.facts`, `.live-row`, and `.back-navigation`; `dist/404.html` still contains `.page-head` where present; no new selector changes inner pages.
- [x] **Step 6 - Wire menu selection, keyboard, sync readout, and desync in main.js** - Update `public/main.js` while keeping the theme toggle, Jakarta clock, scroll progress, copy-email, and reveal behaviors intact. Remove the `#index-card` tilt block. Guard all new DOM lookups. Implement selection state that updates the selected row class and toggles the `hidden` attribute so only the matching preview panel is visible. Selection follows focus, click, and `pointerenter` only when `matchMedia("(pointer: fine)")` matches. Handle ArrowUp and ArrowDown and digit keys 1 to 6 only from a keydown listener on the menu element so no global key capture exists; ArrowUp and ArrowDown move focus between the six links and digit keys select and activate the matching anchor. On selection change, trigger the CSS desync class for roughly 250ms (restart cleanly on rapid changes) and skip adding it when reduced motion is requested. Update the `SYNC ##%` readout from the same scroll fraction calculation as `#progress`, formatted as two digits from `00` to `100`, updated on load and scroll, while preserving existing progress behavior. *Done when:* `bun run build` succeeds; `public/main.js` has no `index-card` reference; new key handling is attached to the menu element only, with no `window` or `document` keydown listener; the readout formatting and shared progress calculation are present; no inline script or `on*` handler was added to any Astro file; the theme, clock, progress, copy-email, and reveal code paths are still present; the no-JS `dist/index.html` still has the first preview panel visible and the other five `hidden`.
- [x] **Step 7 - Final verification sweep** - Run `bun run build` and collect static evidence for the whole feature. *Done when:* the build succeeds; `dist/index.html` contains all six ids, all six menu rows with exact labels and hrefs, the HUD labels, and one visible plus five hidden preview panels; `Layout.astro` was not changed and no new inline script or `on*` handler exists; the listed inner-page classes still appear in their built pages; the contrast values in this spec match the CSS tokens and all pass 4.5:1; no new dependencies, locks, binary assets, or config changes were introduced; newly written text contains no em dash, en dash, or ellipsis character. If a browser is available, manually confirm keyboard Tab, ArrowUp and ArrowDown, digits 1 to 6, fine-pointer hover, no touch hover selection, reduced motion, no-JS, both themes, and 360px width; report only checks that were actually run.

## Files / areas

- `src/pages/index.astro`: console hero markup, preview panels from existing collections, section ids and memory-block headers, ticker markup retained.
- `src/styles/global.css`: accent tokens, home-scoped console and memory-block styles, responsive and reduced-motion rules, removal of dead index-card styles.
- `public/main.js`: sequence selection, keyboard and pointer handling, preview panel visibility, desync class, scroll sync readout, removal of index-card tilt.
- Not touched: `src/layouts/Layout.astro` meta/SEO/JSON-LD, content collections, inner page templates, build and CI config, `package.json`, `bun.lock`.

## Data / contracts

- No schema, API, persistence, auth, or server changes. Preview data is generated at build time from the existing `getCollection('projects')` and `getCollection('blog')` queries already in `src/pages/index.astro`: featured projects filtered non-draft and featured, sorted by `order`; latest posts filtered non-draft, sorted newest first, sliced to 4.
- Menu contract: rows `01 IDENTITY`, `02 PRINCIPLES`, `03 SELECTED WORK`, `04 PROCESS`, `05 WRITING`, `06 CONTACT` link to `#identity`, `#principles`, `#work`, `#process`, `#writing`, `#contact` respectively. `id="identity"` is on the hero console; the other five ids are on the memory-block sections.
- Preview contract: six panels mapped 1 to 1 to the six menu rows; panel 1 visible initially, panels 2 to 6 have `hidden`; whole preview area `aria-hidden="true"` and non-focusable; panel content is plain text only and every fact is repeated in the sections below.
- Token contract and contrast values are recorded in the Tokens and styling section above and must not drift.
- DOM hooks for behavior are home-only (menu container, six menu links, preview container, six preview panels, sync readout, console frame); names may follow repository kebab-case conventions, and missing nodes must be guarded.

## Testing

No unit test runner or browser test runner is configured. The automated gate is `bun run build` (verified passing on this checkout before spec writing, with existing Astro/Vite warnings only). Use static checks on `dist/index.html` and built inner pages for the observable `Done when` criteria: ids and anchors, exact labels, preview `aria-hidden` and `hidden` attributes, absence of new inline scripts, inner-page class presence, and token/contrast values. Do not add a test runner or browser runner in this feature. Manual browser checks for keyboard, pointer, reduced motion, no-JS, themes, and 360px layout are optional evidence when a browser is available and must not be claimed if not run.

## Notes for the AI

- This design is already decided; do not re-litigate it or add extra sections, controls, or copy.
- Preserve the existing warm monochrome base, both themes, and all existing site copy word for word. Do not rewrite lines to remove punctuation that is part of existing copy; the no-em-dash rule applies to newly written text.
- Keep all CSS in `src/styles/global.css` and all behavior in the external `public/main.js`. CSP forbids inline executable scripts and `on*` attributes.
- Scope every home style so blog, project, post, and 404 pages are unchanged. The home ledger shares class names with `/projects/`; scope home ledger overrides with `body[data-page="home"]` or home-only classes.
- The preview must never contain focusable elements. Keep it `aria-hidden="true"` and keep every fact repeated in the visible sections below.
- Maintain keyboard reachability for all six links, visible focus rings in both themes, and no global key capture.
- Respect `prefers-reduced-motion: reduce` in both CSS and JS: no desync class, no transitions, no animations, no scanline motion.
- Run commands with `bun` (not npm or node) if a local command is needed, and do not start a dev server as part of this feature unless separately requested.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":21516,"specSha256":"4e576f80520e056f85fe2043345097d1674ff997ab5646be6e758309a0f83eca","branch":"refs/heads/feature/animus-memory-console-home-page","head":"4f8158ddb6aea85e6a262ca0d5d7259f0d78f602","baseRef":"refs/heads/master","baseCommit":"4f8158ddb6aea85e6a262ca0d5d7259f0d78f602","sourceTree":"3cd91fd7608c8526184af25394769887b9056de5","landing":"local-merge","absentOptional":[]} -->
