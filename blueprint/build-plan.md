# Build Plan

List the features that make up your project, high level and in rough build order.
Keep each item to one line; the details come later in `/feature`.

Plain bullets are fine. When both planning docs are ready, run `/overview`.
It adds tracking numbers and checkboxes to your feature list before generating
the project overview.

Run `/feature` to spec the next unchecked item, or `/feature 2` to pick one.
Keep completed items checked and append new features as the project grows.
Do not renumber completed features; their archived specs refer to those IDs.

Scaffolding the app and prototyping its look are pre-build steps, not features.
Start with your first real slice of functionality.

## Shipped features

- [x] 1. **Portfolio home page** - hero, working principles, selected work, process note, latest writing, and contact section
- [x] 2. **Project case notes** - project collection schema, archive page, and case-study pages with role/stack/live links
- [x] 3. **Blog** - blog collection schema, year-grouped listing, post pages, and older/newer navigation
- [x] 4. **Draft filtering** - `draft: true` entries excluded from public routes, listings, and feeds
- [x] 5. **Feeds and utility pages** - RSS feed, sitemap, robots.txt, and 404 page
- [x] 6. **Theme system** - dark/light toggle with OS preference, pre-paint boot, persistence, cross-tab sync, and bfcache restore
- [x] 7. **Vanilla JS enhancements** - Jakarta clock, scroll progress bar, scroll reveal, index-card tilt, and copy-email button
- [x] 8. **SEO and metadata** - canonical URLs, Open Graph/Twitter tags, JSON-LD Person schema, favicon, and OG image
- [x] 9. **Accessibility and responsiveness** - skip link, focus-visible styles, reduced-motion support, no-JS fallback, and mobile layout
- [x] 10. **CSP-safe scripts** - all executable JavaScript as external files under `public/` (no inline scripts)
- [x] 11. **GitHub Pages deployment** - workflow builds with Node 22 and deploys `dist/` to GitHub Pages for `erwww.in`

## Planned features

- [x] 12. **Animus memory console home page** - redesign the home page as an Animus-style game-menu memory console with a sequence menu, telemetry preview panel, and memory-block sections, CSS-only and CSP-safe
- [x] 13. **Monochrome deck home page** - light monochrome full-screen deck: six scenes in one viewport, canvas perspective dot-field, scene menu, custom cursor, keyboard/wheel/hash navigation, hairline transitions, self-hosted Geist, flow fallback for mobile/no-JS/reduced motion
