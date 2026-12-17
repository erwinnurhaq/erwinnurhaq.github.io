# erwww.in - Project Overview

<!-- blueprint:source-hash 9d792d785c690b0422e877ff1e8fd052b7f8ba0c1bbb9353942894eea9f65859 -->

> Personal portfolio and writing site for Erwin Nurhaq, a frontend engineer in Jakarta.

## Problem

erwww.in is the personal portfolio and writing site of Erwin Nurhaq, a frontend
engineer in Jakarta. It presents selected client work as concrete case notes,
publishes short blog notes on frontend craft, and gives interested people one
direct way to get in touch.

## Users

- **Prospective freelance/contract clients** - evaluate Erwin's frontend work through case notes and contact him directly.
- **Hiring managers and recruiters** - assess his work, writing, and fit for a project or role.

No accounts or access tiers: the site is fully public.

## Usage model

Public, internet-facing static site with no authentication, user accounts, or
writable server state. Content is edited directly in the repository.

The site is served with a Content-Security-Policy that blocks inline scripts, so
all executable JavaScript lives in external files under `public/`.

## Features

All 13 build-plan features are shipped.

1. **Portfolio home page** (headline) - hero, working principles, selected work, process note, latest writing, and contact section.
2. **Project case notes** - project collection schema, archive page, and case-study pages with role/stack/live links.
3. **Blog** - blog collection schema, year-grouped listing, post pages, and older/newer navigation.
4. **Draft filtering** - `draft: true` entries excluded from public routes, listings, and feeds.
5. **Feeds and utility pages** - RSS feed, sitemap, robots.txt, and 404 page.
6. **Theme system** - dark/light toggle with OS preference, pre-paint boot, persistence, cross-tab sync, and bfcache restore.
7. **Vanilla JS enhancements** - Jakarta clock, scroll progress bar, scroll reveal, memory console menu interactions, and copy-email button.
8. **SEO and metadata** - canonical URLs, Open Graph/Twitter tags, JSON-LD Person schema, favicon, and OG image.
9. **Accessibility and responsiveness** - skip link, focus-visible styles, reduced-motion support, no-JS fallback, and mobile layout.
10. **CSP-safe scripts** - all executable JavaScript as external files under `public/` (no inline scripts).
11. **GitHub Pages deployment** - workflow builds with Node 22 and deploys `dist/` to GitHub Pages for `erwww.in`.
12. **Animus memory console home page** - full-viewport HUD home console with a six-entry memory sequence menu, aria-hidden telemetry preview panels, and memory-block sections with `SEQ` labels; CSS-only and CSP-safe.
13. **Monochrome deck home page** - light monochrome full-screen deck: six scenes in one viewport, canvas perspective dot-field, scene menu, custom cursor, keyboard/wheel/hash navigation, hairline transitions, self-hosted Geist, and a flow fallback for mobile, no-JS, and reduced motion.

## Data model

No database, accounts, or server-side data. Content lives in the repository as
Markdown/MDX files validated by Zod schemas in `src/content.config.ts`. Draft
entries are excluded from every public route and feed. The file name (without
extension) becomes the URL slug via `slugOf()`.

### BlogPost (`src/content/blog/*.{md,mdx}`)

- `title` (string) - post title
- `date` (Date, coerced from frontmatter) - publication date
- `tags` (string[], default `[]`) - topic labels
- `excerpt` (string) - summary used in listings, meta description, and RSS
- `draft` (boolean, default `false`) - hides the post when true
- body (Markdown/MDX) - post content
- id/slug (derived from file name) - used for `/blog/<slug>/`

### Project (`src/content/projects/*.mdx`)

- `title` (string) - project name
- `role` (string) - Erwin's role
- `stack` (string) - technologies used
- `liveUrl` (URL) - live site link
- `repoUrl` (URL, optional) - source link
- `featured` (boolean, default `false`) - shown in home page selected work
- `heroImage` (string, optional) - image path
- `description` (string) - one-line summary
- `order` (number, default `0`) - display ordering
- `draft` (boolean, default `false`) - hides the project when true
- body (MDX) - case-note content
- id/slug (derived from file name) - used for `/projects/<slug>/`

### Theme preference (browser `localStorage`)

- key `theme` - value is `light` or `dark` only; reflected as `data-theme` on `<html>`, defaulting to light when unset or invalid
- a stored value always wins; storage unavailable or empty falls back to light

> Content schema shapes are locked by `src/content.config.ts`; later content features should extend them there rather than duplicating validation.

## Tech stack

- **Astro 7.3** - static site framework with `output: 'static'` and `site: https://erwww.in`
- **TypeScript** - strict mode via `astro/tsconfigs/strict`
- **@astrojs/mdx** - MDX content support
- **@astrojs/rss** - RSS feed generation
- **@astrojs/sitemap** - sitemap generation
- **Vanilla JavaScript** - `public/main.js` shared interactions, `public/home.js` home deck engine, and `public/theme-boot.js` pre-paint theme setup
- **Geist Sans + Geist Mono** - self-hosted variable woff2 under `public/fonts/` (OFL.txt included)
- **Hand-written CSS** - single `src/styles/global.css` using CSS custom properties
- **Bun + Node 22** - package manager (`bun.lock`) and CI runtime
- **GitHub Pages** - static hosting at `https://erwww.in`

No UI framework, CSS framework, test runner, or lint tool is configured.

## Monetization

No monetization is built in: no ads, payments, or memberships. The site supports
freelance/contract inquiries and hiring conversations.

## UI/UX

Monochrome, editorial, notebook-like design. Light is the default theme (`#f1f1ef`
paper, `#0d0d0d` ink on the home page) with a monochrome dark counterpart
(`#0b0b0b` / `#f2f2f0`); Geist Sans and Geist Mono are self-hosted, with a subtle
dot-grid paper background and grain overlay, and a top bar holding the brand,
navigation, Jakarta clock, and theme toggle.

The home page is a full-viewport deck (desktop, fine pointer, no reduced-motion
request): six scenes — `identity`, `principles`, `work`, `process`, `writing`,
`contact` — switched without page scroll, a canvas perspective dot-field behind
them whose shape morphs per scene, a hairline frame, a fixed scene menu under the
bar, ghost numerals, a custom cursor ring, and a 1px wipe on each scene change.
Navigation works by wheel, arrow/PageUp/Down/Home/End keys, digits 1–6, the scene
menu, and `#hash` deep links. Phones, no-JS, and `prefers-reduced-motion` fall back
to a normal scrolling document with the same content. Home uses strict greyscale
with `--accent` mapped to ink; inner pages keep their accent tokens. Reading pages
are calm and typographic with bordered case facts and code blocks. Copy is
first-person, conversational, and direct. Motion is subtle and disabled under
`prefers-reduced-motion`.

Main routes:

- `/` - portfolio home deck: identity, principles, selected work, process note, latest writing, contact
- `/projects/` - project archive
- `/projects/<slug>/` - project case note with role/stack/live facts
- `/blog/` - year-grouped post listing
- `/blog/<slug>/` - post page with older/newer navigation
- `/rss.xml` - blog RSS feed
- `/sitemap-index.xml` - generated sitemap
- `/robots.txt` - crawl rules and sitemap pointer
- 404 page - not-found fallback with links home and to work

## Deployment

- **Host:** GitHub Pages with custom domain `erwww.in`
- **App type:** static site
- **Build command:** `npm run build`
- **Output directory:** `dist/`
- **CI runtime:** Node 22, `npm ci` in `.github/workflows/deploy.yml`
- **Trigger:** push to `master` and manual `workflow_dispatch`
- **Env vars:** none
- **Database/storage/workers/cron:** none
- **Health check path:** not applicable (static site)
- **Domain notes:** `public/CNAME` sets `erwww.in`; canonical and sitemap URLs use `https://erwww.in`

## Open questions

> TODO (confirm): whether any future monetization plan exists (from `project-plan.md` section 6).
