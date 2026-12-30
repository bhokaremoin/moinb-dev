# Orbit Home Page Implementation Plan

> Executed natively in one session (Moin gave the go-ahead in chat on 2026-12-30).

**Goal:** Turn the home page into one place in orbit, joined by a cable from Jarvis's lab to a rocket launch.

**Architecture:** The page's HTML reserves a `StationSpot` for every stop. `background-scene.ts` measures those
spots and draws a sky, stars, stations and a cable behind the page in one canvas. Jarvis keeps a canvas of
its own, now inside a space station.

**Tech stack:** Next.js 16, React 19, three.js 0.188, Tailwind v4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-30-orbit-home-page-design.md`

## Global constraints

- Page text and its order don't change. three.js loads only through `import()`.
- Text meets WCAG AA in both themes. No sideways scroll. Tap targets 44px on phones.
- Works with reduced motion (still), without WebGL (CSS sky) and without a graphics card (page responsive).
- Moin's additions: a station for each featured project (up to 5), a palette check, and Jarvis working inside
  a space station instead of on a floating floor.

## Review focus

- No posts: the Writing section is absent, and the cable goes from the last project to the launch.
- A project with no `station` in its file: it gets the general "website" station.
- The theme changes while the page is open: the sky follows it, also with reduced motion.
- The window is resized or the text reflows: stations stay in their spots.
- Five featured projects: all five show, each with a station.

## Tasks

1. **Spots in the page.** `station-kinds.ts` (`STATION_KINDS`, `StationKind`), `StationSpot.tsx`, `station` in the
   project schema, `FEATURED_LIMIT = 5`. Layout tests: spots don't overlap text and fit the window at every size.
2. **Pure parts.** `cable-route.ts` (`routeCable(start, stops, pageWidth)`), `planetAt` in `background-timeline.ts`,
   `daylight.ts` (`isDaytime`, `watchDaylight`), each with unit tests first.
3. **Stations.** One file per kind in `src/home/background/stations/`, on a shared platform.
4. **The scene.** `sky.ts`, `stars.ts`, `cable.ts`, `background-scene.ts`, `PageBackground.tsx`. e2e: moves, still, no
   WebGL, theme change.
5. **Space station.** `src/home/miniature/station-hull.ts` round the existing lab.
6. **Palette.** Compare options on the real page, choose, update tokens, share cards and the visual checklist.
7. **Finish.** `npm run check`, e2e, frame rate with and without a graphics card, `visual-review`, docs, PR, review.
