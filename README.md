# moinb.dev

Source for [moinb.dev](https://moinb.dev): my personal portfolio, project case studies and blog.

| URL                  | What                            |
| -------------------- | ------------------------------- |
| `moinb.dev`          | Portfolio home, `/now`, `/uses` |
| `projects.moinb.dev` | Projects index and case studies |
| `blogs.moinb.dev`    | Blog, RSS feed at `/rss.xml`    |

It is one Next.js app. `src/proxy.ts` maps each hostname onto internal routes (`/projects/*`,
`/blog/*`), and every URL is built by `src/routing/site-urls.ts` from `NEXT_PUBLIC_ROOT_DOMAIN`.

Built with [Claude Code](https://claude.com/claude-code). Project-specific context lives in
`CLAUDE.project.md`.

## Development

Requires Node 24 (see `.nvmrc`).

```bash
npm install
npm run dev     # http://moinb.localhost:3000, http://projects.moinb.localhost:3000, http://blogs.moinb.localhost:3000
npm run check   # format check, lint, typecheck, unit tests
npm run e2e     # Playwright tests against a production build
npm run build   # production build
```

Browsers resolve `*.localhost` to your machine, so no `/etc/hosts` changes are needed.

## Editing content

- **Profile** (name, intro, experience, email, socials): `content/site.ts`
- **3D miniature** (home page): Jarvis, Moin's AI agent. The greeting is `greeting` in `content/site.ts`;
  the rest is in `src/home/miniature/`: looks in `character.ts`, desk in `workspace.ts`, lab equipment
  in `laboratory.ts`, the space station round it in `station-hull.ts`, and the timing of every move in
  `performance-timeline.ts`.
- **3D background** (home page, projects page and case studies): the sky, the cable and the small stations are in `src/background/`.
  A project picks its station with `station:` in its frontmatter and a job with `station` in
  `content/site.ts`; the names are in `station-kinds.ts`. To add a kind, name it there, write
  `stations/<name>.ts` and list it in `stations/create-station.ts`. Up to five projects with
  `featured: true` show on the home page; the projects page shows every case study. The blog has a
  still CSS version of the same sky (`StillSky.tsx`), with no 3D.
- **Projects**: `content/projects/*.mdx`. Frontmatter is validated at build time; see
  `velite.config.ts` for every field. Use `<ArchitectureDiagram />` and `<MetricCards />` in the
  body to place the diagram and results; set `caseStudy: false` for archive-only entries.
- **Posts**: `content/posts/*.mdx` with `title, date, tags, til, summary`. Code blocks take a
  filename with ` ```ts title="file.ts" `; use `<Callout>` for asides.
  Images go in `content/posts/images/<slug>/` as `![alt](./images/<slug>/x.webp "caption")`, each in its
  own paragraph. A ` ```mermaid title="..." ` block becomes a diagram (flowchart, sequence or
  state). Put spaces around arrows and declare a subgraph's nodes inside it. Groups inside
  groups (subgraphs, states, sequence blocks) aren't supported; the build names any line it can't draw.
  `content/sample-posts/` is test data: the test commands build it instead of `content/posts/`.
- **/now and /uses**: `content/pages/*.mdx`
- **Résumé**: `resumeUrl` in `content/site.ts`. It links to Google Drive because the PDF has a
  phone number and this repo is public. To update it, use **Manage versions** on the Drive file; the
  link stays the same.

Content still to be replaced is marked `PLACEHOLDER`.

## Environment variables

| Variable                                                           | Where                                    | Purpose                                                                                                                                   |
| ------------------------------------------------------------------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_ROOT_DOMAIN`                                          | Vercel **Production** only (`moinb.dev`) | Serves each section on its subdomain. Leave unset on Preview: the site then uses plain paths (`/projects/...`) on the single preview URL. |
| `NEXT_PUBLIC_GISCUS_REPO`, `_REPO_ID`, `_CATEGORY`, `_CATEGORY_ID` | optional                                 | Turns on Giscus comments on posts (all four required). Values come from [giscus.app](https://giscus.app).                                 |

## Deploying to Vercel

`.dev` is on the HSTS preload list, so browsers only ever use HTTPS: a host without a valid
certificate is unreachable, with no "continue anyway" option. Vercel issues each certificate a few
minutes after DNS points at it. Nothing is served on these domains yet, so that gap is harmless;
just don't share the links until all three certificates are valid.

1. Import the repo into Vercel (framework: Next.js) and set `NEXT_PUBLIC_ROOT_DOMAIN=moinb.dev`
   for the Production environment only.
2. In **Settings → Domains**, add `moinb.dev`, `projects.moinb.dev` and `blogs.moinb.dev` to the
   project.
3. At your DNS provider, add the records Vercel asks for: two `A` records for the apex (replacing
   any parking records) and a `CNAME` each for `projects` and `blogs`. Vercel lists them next to
   each domain in **Settings → Domains**; from the terminal, `npx vercel login` and then
   `npx vercel domains verify <domain>` prints the same records. The values are specific to the
   project, so copy them from Vercel rather than from older guides.
4. Wait until Vercel shows a valid certificate for all three domains, then open each over HTTPS.
   Turn on Web Analytics in the Vercel dashboard.
