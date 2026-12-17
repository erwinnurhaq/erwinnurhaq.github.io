# Project Plan

**Requirements source:** none

## 1. Problem - What problem are we solving?

erwww.in is the personal portfolio and writing site of Erwin Nurhaq, a frontend
engineer in Jakarta. It shows selected client work as concrete case notes,
publishes short blog notes on frontend craft, and gives interested people one
direct way to get in touch.

## 2. Users - Who is this for?

Prospective freelance/contract clients and hiring managers or recruiters
evaluating Erwin's frontend engineering work, writing, and fit for a project or
role.

## 3. Features - What does the MVP need?

Already shipped:

- Home page with Animus memory console (full-viewport HUD console, six-entry memory sequence menu, aria-hidden telemetry preview panels), working principles, selected work, process note, latest writing, and contact section (email, copy-email button, GitHub, LinkedIn)
- Project collection: archive page and case-study pages backed by Markdown/MDX
- Blog collection: year-grouped listing and post pages with older/newer navigation
- Draft filtering so `draft: true` entries never appear on public routes or feeds
- RSS feed, sitemap, robots.txt, and a 404 page
- Dark/light theme toggle with OS preference detection, pre-paint theme boot, cross-tab sync, and bfcache restore
- Vanilla JS enhancements: Jakarta clock, scroll progress bar, scroll reveal, memory console menu interactions, copy-email button
- Responsive layout, skip link, visible focus styles, reduced-motion support, and no-JS fallback
- SEO metadata: canonical URLs, Open Graph/Twitter tags, JSON-LD Person schema, favicon, and OG image
- Static GitHub Pages deployment via GitHub Actions

## 4. Data - What are we storing?

No database, accounts, or server-side data. Content lives in the repository as
Markdown/MDX files validated by Zod schemas in `src/content.config.ts`:

- Blog posts: title, date, tags, excerpt, draft flag, body
- Projects: title, role, stack, live URL, optional repo URL, featured flag, optional hero image, description, display order, draft flag, body

The only browser-side storage is the selected theme in `localStorage` under the
`theme` key. Static images and assets live in `public/`.

## 5. Tech - What stack are we using?

- Astro 7.3 with static output (`site: https://erwww.in`)
- TypeScript (strict, `astro/tsconfigs/strict`)
- `@astrojs/mdx`, `@astrojs/rss`, `@astrojs/sitemap`
- Vanilla JavaScript in `public/main.js` and `public/theme-boot.js`
- One hand-written stylesheet in `src/styles/global.css` using CSS custom properties
- Node 22 in GitHub Actions; npm with `package-lock.json`
- Deployed to GitHub Pages at `https://erwww.in` (custom domain via `public/CNAME`)

No UI framework, CSS framework, test runner, or lint tool is configured.

## 6. Monetize - How will this make money?

No monetization is built in: no ads, payments, or memberships. The site supports
freelance/contract inquiries and hiring conversations.

> TODO (confirm): note any future monetization plan if one exists.

## 7. UI/UX - How should this look and feel?

Monochrome, editorial, notebook-like design with two themes: warm dark default
(`#121211`) and off-white light theme (`#faf9f6`), system sans and mono type,
subtle dot-grid paper background and grain overlay, sticky top bar with brand,
navigation, Jakarta clock, and theme toggle. The home page is an Animus-style
memory console: a full-viewport HUD console with corner ticks and scanlines, a
six-entry memory sequence menu linked to page sections, and aria-hidden
telemetry preview panels built from site collections. Memory-block sections
below carry `SEQ 02` through `SEQ 06` labels and corner ticks. Accent tokens are
bright cool cyan (`#8be9ff`) in dark theme and dark teal (`#0a6b82`) in light
theme. Reading pages are calm and typographic with bordered case facts and code
blocks. Copy is first-person, conversational, and direct. Motion is subtle and
disabled under `prefers-reduced-motion`, including the preview desync animation.

## 8. Deployment - Where and how will this ship?

- Host: GitHub Pages with custom domain `erwww.in`
- App type: static site
- Build command: `npm run build`
- Output directory: `dist/`
- Node version in CI: 22, dependencies installed with `npm ci`
- Workflow: `.github/workflows/deploy.yml` runs on push to `master` and manual `workflow_dispatch`, builds, uploads the Pages artifact, and deploys
- Env vars: none
- Database/storage/workers/cron: none
- Health check path: not applicable (static site)
- Domain notes: `public/CNAME` sets `erwww.in`; canonical and sitemap URLs use `https://erwww.in`

## 9. Usage model and constraints (optional)

Public, internet-facing static site; no authentication, user accounts, or
writable server state. Content is edited directly in the repository.

The site is served with a Content-Security-Policy that blocks inline scripts, so
all executable JavaScript is kept in external files under `public/`.
