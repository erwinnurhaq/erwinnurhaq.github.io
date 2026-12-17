# Coding Standards

> Project conventions for erwww.in, derived from the existing Astro site. Edit
> when conventions change.

## TypeScript

- Strict mode enabled via `astro/tsconfigs/strict`
- No `any` types - use proper typing or `unknown`
- Type content helpers against Astro collection types (for example `CollectionEntry<'blog'> | CollectionEntry<'projects'>`)
- Declare page/layout prop interfaces in Astro frontmatter (`export interface Props`)
- Use type inference where obvious, explicit types where helpful

## Astro

- Static output (`output: 'static'`); do not add a server adapter or SSR route without a current requirement
- Pages live in `src/pages`; dynamic routes use `[...slug].astro` with `getStaticPaths()`
- Layouts live in `src/layouts`, components in `src/components`
- Read content with `getCollection()` and `render()` from `astro:content`
- Filter out `draft: true` entries on every route, listing, and RSS feed
- Derive URL slugs with `slugOf()` from `src/utils/slug.ts` (strips the file extension from the content-layer `id`); do not rely on the legacy `entry.slug`
- Collection schemas and frontmatter validation live in `src/content.config.ts`

## Client-side JavaScript

- No framework or client UI library; progressive enhancement uses small vanilla JS files in `public/`
- Keep scripts as external files referenced from Layout (`public/theme-boot.js`, `public/main.js`); the site is served with a Content-Security-Policy that blocks inline scripts, so never inline executable JavaScript
- Keep `theme-boot.js` synchronous and pre-paint; it always sets an explicit `data-theme` (`dark` or `light`) on `<html>`
- Scripts must degrade gracefully: guard optional DOM nodes, wrap `localStorage`/clipboard calls in `try/catch`, respect `prefers-reduced-motion`, and keep content visible without JS
- Theme values are validated (`light` or `dark` only) and persisted in `localStorage` under `theme`, with bfcache and cross-tab resync

## Styling

- One hand-written global stylesheet: `src/styles/global.css`
- Define theme tokens as CSS custom properties in `:root` (dark default) and `[data-theme="light"]`; reference tokens instead of hard-coded colors in rules
- System font stacks only (`--sans`, `--mono`); no webfonts
- Class-based styling; existing markup also uses occasional small inline `style` attributes for one-off tweaks, so follow the surrounding pattern rather than introducing a styling system
- Support both themes and the mobile breakpoint (`max-width: 860px`); disable animation/transition under `prefers-reduced-motion`

## Content

- Blog posts live in `src/content/blog/*.{md,mdx}` with required `title`, `date`, `excerpt`, optional `tags`, and `draft`
- Projects live in `src/content/projects/*.mdx` with `title`, `role`, `stack`, `liveUrl`, `description`, optional `repoUrl`, `heroImage`, `featured`, `order`, and `draft`
- Draft entries stay in the repo with `draft: true` and are excluded from all public routes and feeds
- Static assets referenced by content go in `public/` (for example `public/blog/<slug>/hero.webp`)
- Site copy stays first-person, conversational, and direct; avoid corporate buzzwords and invented claims

## File Organization

- Components: `src/components/Name.astro`
- Layouts: `src/layouts/Layout.astro`
- Pages: `src/pages/[route].astro`; collection detail routes `src/pages/[collection]/[...slug].astro`
- Content: `src/content/[collection]/[slug].{md,mdx}`
- Utilities: `src/utils/[utility].ts`
- Public scripts and assets: `public/`
- Styles: `src/styles/global.css`

## Naming

- Astro components: PascalCase (`ThemeToggle.astro`, `Footer.astro`)
- Route files: lowercase, hyphens where needed (`rss.xml.js`, `blog/[...slug].astro`)
- Functions: camelCase (`slugOf`)
- Content filenames: kebab-case (`figma-to-functional.mdx`), used directly as URL slugs
- CSS classes and DOM ids: kebab-case (`theme-toggle`, `index-card`, `copy-email`)

## Error Handling

- The static build is the primary correctness gate; Zod collection schemas fail the build on malformed frontmatter
- Client scripts guard missing elements (`if (!el) return`) and fall back safely when clipboard or storage APIs are unavailable
- No backend or global error-reporting layer exists

## Testing

No unit test runner or `test` command is configured yet. Testing is opt-in:
adding a runner (Vitest is the natural fit for this TypeScript stack) is a
deliberate setup step through `/tests` and should add a `test` command to
`AGENTS.md` with a small example test.

**The opt-in switch is one signal: a `test` command in the Commands section of
`AGENTS.md`.** Once declared, tests become a gate for logic-bearing steps. Scope
unit tests to pure logic where a wrong answer is possible (for example slug
derivation in `src/utils/slug.ts`); verify UI and integration behavior with the
build and browser evidence instead. Test files live next to source files (for
example `slug.test.ts`), and an empty suite should fail rather than pass.

When `AGENTS.md` declares a `Verify` command, treat it as the umbrella automated
gate (typecheck, tests, then build when available). No `Verify` command is
declared yet; `/ci` owns Verify and CI setup.

## Browser Verification

No browser test runner is configured. For UI behavior, use the dev server
(`npm run dev`), production build (`npm run build`), browser screenshots, and
manual checks rather than assuming code works. Do not add a browser runner
silently in the middle of an unrelated feature; setup belongs to `/tests browser`.

## Code Quality

- No commented-out code unless specified
- No unused imports or variables
- Keep functions focused and small

## Comments

Write code that explains itself; comment only what the code cannot say.
Over-commenting is a common AI tell, so resist it.

- Comment the **why**, not the **what**. Delete any comment that restates the code.
- No banner/header blocks, section dividers, or step-by-step narration of obvious
  code. A file does not need a comment announcing each region.
- A comment earns its place only when it captures something the code can't: a
  non-obvious decision, a gotcha or workaround, why a value is what it is, or a
  link to a spec or issue.
- Prefer self-documenting names and small functions over explanatory comments.
- Keep doc comments minimal: a one-line purpose on an exported type or function is
  plenty; don't write JSDoc that just repeats the signature.
- When in doubt, leave the comment out.

## Writing

- No em dashes (U+2014) in generated content: docs, comments, commit messages,
  READMEs, specs. They read as AI-generated.
- Use a hyphen for `term - description` separators; rephrase prose with commas,
  parentheses, or a colon. Avoid en dashes and the ellipsis character too.
