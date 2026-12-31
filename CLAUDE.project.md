# Project context

**moinb.dev**: Moin's personal portfolio, project case studies and blog, built to help Moin get
hired and later build a personal brand. Public repo: https://github.com/bhokaremoin/moinb-dev.
Hosting: Vercel (setup steps in `README.md`). Design reference: the approved static demo at
https://claude.ai/artifact/Lx4txZYZjSSnisU2EE9Fez. Spec and plan: `docs/superpowers/`.

## Architecture

- One app, three hosts: `moinb.dev` (home, /now, /uses), `projects.moinb.dev`, `blogs.moinb.dev`.
  `src/proxy.ts` → `resolveRoute` (`src/routing/`) rewrites section hosts onto internal routes
  `/projects/*` and `/blog/*`, redirects those paths on the root host to the subdomain, and 404s
  unknown slugs.
- Build every URL with `sectionUrl` / `sectionPath` / `sectionHref` from `src/routing/site-urls.ts`;
  never hand-write a host. `NEXT_PUBLIC_ROOT_DOMAIN` unset = path mode (Vercel previews).
- Content: MDX in `content/`, compiled by Velite (`velite.config.ts`) into `.velite/`, imported as
  `#site/content`. Profile data in `content/site.ts` (`@content/site`).
- Theme: `theme` cookie on the root domain, applied by an inline `<head>` script before paint.
- Code is organised by feature: `src/home`, `src/projects`, `src/blog`, `src/command-palette`,
  `src/theme`, `src/site-shell`, `src/seo`, the 3D background in `src/background`, shared bits in `src/ui`.

## Stack

- Next.js 16 (App Router, `src/` dir, Turbopack, `cacheComponents` enabled), React 19, TypeScript (strict)
- Velite + MDX, rehype-pretty-code + Shiki (github-light-default / github-dark-default; the github-light and github-dark-dimmed comment greys fail AA contrast), cmdk, next/og
- three.js (plain, no react-three-fiber) for the hero miniature in `src/home/miniature/` and the page background in
  `src/background/` (shared parts in `src/scene-kit/`); the character is
  built from shapes in code, so there is no model file
- Vercel Analytics (`src/analytics/SiteAnalytics.tsx` is the only place to swap it), optional Giscus
- Tailwind CSS v4 (configured in CSS via `@theme` in `src/app/globals.css`; no `tailwind.config` file)
- Vitest + React Testing Library + jsdom for unit/component tests; Playwright (Chromium) for e2e
- ESLint (`eslint-config-next`) + Prettier (with `prettier-plugin-tailwindcss` for class sorting)
- Node 24 (`.nvmrc`, and `engines` in `package.json`, which is what Vercel builds with), npm

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on http://moinb.localhost:3000 (+ `projects.` / `blogs.` subdomains) |
| `npm run check` | **Full test command**: format check, lint, typecheck, tests. Must pass before done. |
| `npm run e2e` | Playwright against a production build on `*.moinb.localhost:3200` |
| `npm run visual` | Screenshots of the major pages at 4 sizes into `visual-output/` (not run in CI) |
| `npm run content` | Velite build (strict); `typecheck` runs it first |
| `npm run content:samples` | The same with `content/sample-posts/` in place of `content/posts/`; `test`, `e2e` and `visual` use it |
| `npm run build` | Production build (CI also runs this) |
| `npm test` / `npm run test:watch` | Vitest once / in watch mode |
| `npm run format` | Prettier write |

CI (`.github/workflows/ci.yml`) runs `npm run check` + `npm run build`, and `npm run e2e` in a
second job, on every PR and push to `main`.

## Before a PR

- **UI changes** (anything a visitor can see): run the `visual-review` skill before opening the PR
  and put its summary line in the PR description. Checklist: `docs/design/visual-checklist.md`.

## Gotchas

- **Read `AGENTS.md`**: Next 16 differs from older versions; the authoritative docs are in
  `node_modules/next/dist/docs/`. `next dev` regenerates `AGENTS.md`, so keep it committed.
- `typecheck` runs `next typegen` first: global route types like `LayoutProps`/`PageProps` are
  generated, so plain `tsc` fails on a fresh checkout.
- Vitest can't render `async` Server Components; test those with E2E tests instead.
- Next stops the first `next build` an agent runs with a "known security vulnerability" upgrade
  notice (exit code 1) whenever the installed version has advisories; it means upgrade `next`.
  Local builds need the Bash sandbox off (Google Fonts download). Turbopack "Module not found ...
  font/google" errors come from a stale `.next` cache: `rm -rf .next`.
- Tests are colocated next to the code (`page.test.tsx` beside `page.tsx`).
- `CLAUDE.md` and `.claude/harness/` are managed by the harness and excluded from Prettier;
  don't edit them here.
- `npm audit` reports high-severity issues in `braces` via `eslint-config-next`. Dev-only lint
  tooling, not shipped; the suggested `--force` fix downgrades to Next 14's config, so ignore it
  until upstream updates.
- Local dev uses the root `moinb.localhost`, not bare `localhost`: browsers never send a
  `Domain=localhost` cookie to subdomains, so the theme wouldn't carry across hosts.
- Velite drops a file that fails schema validation and still exits 0 unless run with `--strict`;
  `content` and `next build` are strict, the dev watcher is not.
- Unknown slugs on `[slug]` pages would stream a 200 before `notFound()` (PPR fallback shell), so
  the proxy 404s them using `.velite/published-slugs.json`, by rewriting to a path no route
  matches. Never rewrite to `/_not-found`: Vercel serves that prerendered page with a 200, while
  `next start` (and so e2e) returns 404, so only production shows the bug. On a section host, every single-segment
  path must be a published slug, a section file (`SECTION_FILES`) or a shared file
  (`SHARED_PATHS`) in `src/routing/resolve-route.ts`. **A new file in `public/` or a new section
  route handler must be added there**, or subdomains will 404 it.
- Tests never read `content/posts/`: `SAMPLE_POSTS=true` makes Velite build `content/sample-posts/`
  instead. After `npm test`, `.velite/` holds the samples until the next `dev`, `build` or `content`, so
  restart a dev server that was open during a test run.
- The blog may be empty: `postStaticParams` returns a stand-in slug then, because Next fails the
  build when `generateStaticParams` returns nothing.
- Mermaid blocks are drawn by `beautiful-mermaid` while Velite builds (`src/content/remark-mermaid-diagrams.ts`).
  Its own `<style>` is removed: it loads Google Fonts and its colour names clash with ours, so the drawing
  is coloured by `.mermaid-diagram` in `globals.css`. Bad images and diagrams fail the strict build.
  The renderer silently skips lines it can't read, so `mermaid-syntax.ts` rejects them first; a new diagram
  type needs its rules there.
- `[slug]` pages export `instant = false`: every real slug is prerendered; dev validation would
  otherwise flag awaiting `params`.
- OG images are route handlers at `/<slug>/og.png`, not `opengraph-image` files: the file
  convention emits internal `/projects/...` URLs. Fonts for them live in `src/seo/fonts/`.
- Compiled MDX is called as a plain function in `MdxContent` (React Compiler lint forbids creating
  components during render; compiled MDX has no hooks).
- Vitest runs with `NEXT_PUBLIC_ROOT_DOMAIN=moinb.dev` on a jsdom URL of `https://moinb.dev/`, so
  component tests assert production URLs and cookies.
- The 3D background (home page, projects page, case studies) is a `PageBackground` around the page's content.
  It draws into the empty `StationSpot` divs inside it and measures them on every resize or reflow. It finds
  the spots once, so filters hide spots instead of removing them. To move or resize a station, change its spot's classes, never the scene.
- `src/background/station-kinds.ts` is imported by `velite.config.ts`, so it must not import three.js or use
  the `@/` alias.
- `src/home/miniature/miniature-scene.ts` and `src/background/background-scene.ts` must only be
  loaded with `import()` (as `HeroMiniature` and `PageBackground` do):
  a static import puts three.js (about 140 KB compressed) into the first load of every page that uses them.
- Keep reduced motion's `transition-duration` at exactly 0s: at 0.01ms every property still changes a moment
  late, and the background measures stations in their old place.
