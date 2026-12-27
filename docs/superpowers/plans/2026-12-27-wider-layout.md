# Wider Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Widen the shared page column to 1120px, keep text at ~65ch, put project cards two across
from 1024px, and fix four review issues (phone tap targets, dark palette backdrop, code scroll
cue, /now and /uses heading gap).

**Architecture:** One change to the `page-column` utility widens nav, main and footer together.
Text caps live in CSS (`.article-prose` already caps `p, li`) plus Tailwind `max-w-[65ch]` on
intros and summaries. Every measurable rule is a new test in `e2e/layout.spec.ts` (TDD: red
first). Visual-only fixes are checked by the `visual-review` skill.

**Tech Stack:** Next.js 16, Tailwind CSS v4 (`src/app/globals.css`), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-wider-layout-design.md`

## Global Constraints

- Column: `page-column` max-width **1120px**; side padding unchanged (`max(16px, safe-area)`).
- Body text lines ≤ 65ch; the test allows up to 70ch.
- Project cards two per row from **1024px** (`lg:`); an odd last card stays in the left cell at half width.
- Tap targets ≥ **44px** tall at phone size (390×844).
- Phone (390) and tablet (768) layouts must not change apart from the four fixes.
- Existing layout rules (no sideways scroll, shared left edge, no nav overlap) keep passing.
- `npm run check` and `npm run e2e` pass at the end of every task. Conventional Commits.

## Review Focus

1. **Wide text in non-prose places**: blog list summaries, project card summaries and page intros
   would run the full 1088px. Task 1 caps them and its readable-lines test samples a post paragraph
   and a case-study paragraph; the visual review checks the rest.
2. **Tap-target fix changing desktop looks**: bigger hit areas must not visibly bloat the laptop
   nav. Use `min-h-11` with flex centring on the elements, not larger fonts; the visual review
   compares laptop nav before/after.
3. **Hidden "About" link on phone**: the tap-target test must skip zero-size items, like the overlap rule.
4. **Two-up cards when a filter leaves one project**: the single card must stay half width and
   left-aligned, not stretch (Task 2 test covers the first-two-share-a-row case; the visual review the rest).
5. **Code fade on short blocks**: the scroll cue must not appear on code that fits (Task 4 uses
   background-attachment scroll shadows, which only show when content overflows).

---

### Task 1: Wider column and readable text

**Files:**

- Modify: `src/app/globals.css` (`@utility page-column`)
- Modify: places that render free text wider than prose, found by grep for summary/intro text:
  `src/blog/*` list item summary, `src/projects/ProjectCard.tsx` summary, page intro paragraphs
- Modify: `docs/design/visual-checklist.md` (laptop rule)
- Test: `e2e/layout.spec.ts`

**Interfaces:**

- Consumes: `PAGES`, `SCREEN_SIZES` from `visual/targets.ts`.

- [ ] **Step 1: Write the failing tests** in `e2e/layout.spec.ts`, inside the per-size loop:

```ts
// only for size.width >= 1280
test(`${target.name} uses the screen`, async ({ page }) => {
  await page.goto(target.url);
  const main = await boxOf(page.locator("main"));
  expect(main.width).toBeGreaterThanOrEqual(1000);
});
```

and, for `post` and `case-study` targets only, at every size:

```ts
test(`${target.name} keeps body lines readable`, async ({ page }) => {
  await page.goto(target.url);
  const paragraph = page.locator(".article-prose > p").first();
  const { width, fontSize } = await paragraph.evaluate((el) => ({
    width: el.getBoundingClientRect().width,
    fontSize: parseFloat(getComputedStyle(el).fontSize),
  }));
  // 1ch ≈ 0.5em in the body font; 70ch is the ceiling.
  expect(width).toBeLessThanOrEqual(70 * 0.5 * fontSize);
});
```

Use `test.skip(condition)` or a plain `if` around the test definitions, following the file's style.
Measure the content box of `main` (it has no horizontal padding of its own; `page-column` padding
applies, so compare `main.width - 32` if needed and note it in the test).

- [ ] **Step 2: Run and see it fail.** `npx playwright test e2e/layout.spec.ts --grep "uses the screen"`.
      Expected: FAIL at laptop and wide (width ≈ 680). The readable-lines test should already pass (the
      prose cap exists); prove it can fail by temporarily removing `max-width: 65ch` from `.article-prose
p, li`, run `--grep readable`, see FAIL at laptop/wide, revert.

- [ ] **Step 3: Implement.** `page-column` max-width 680px → 1120px. Add `max-w-[65ch]` to the
      free-text elements listed in Files (summaries, intros). Leave code blocks, diagrams, metric cards
      and the facts grid at full width.

- [ ] **Step 4: Run the layout spec.** `npx playwright test e2e/layout.spec.ts`. Expected: all pass,
      including the existing three rules.

- [ ] **Step 5: Update the checklist.** In `docs/design/visual-checklist.md`, replace the laptop
      and wide line with: "**Laptop (1280px) and wide (1440px):** the main column is about 1100px; body
      text stays at about 65 characters a line; project cards sit two across."

- [ ] **Step 6: Verify and commit.** `npm run check && npm run e2e`.
      `feat(layout): widen the page column to 1120px on laptop screens`

### Task 2: Project cards two across

**Files:**

- Modify: `src/home/FeaturedProjects.tsx`, `src/projects/ProjectFilters.tsx` (`grid gap-4` → add `lg:grid-cols-2`)
- Modify: `src/projects/ProjectCard.tsx` if its inner `sm:grid-cols-[150px_1fr]` is too cramped at half width (switch the inner layout to stacked inside the two-up grid: `sm:grid-cols-[150px_1fr] lg:grid-cols-1`)
- Test: `e2e/layout.spec.ts`

- [ ] **Step 1: Write the failing test**, for the `projects` target at sizes ≥ 1280:

```ts
test(`projects shows cards side by side`, async ({ page }) => {
  await page.goto(projectsUrl);
  const cards = page
    .getByRole("main")
    .getByRole("link")
    .filter({ has: page.locator("h3") });
  const first = await boxOf(cards.nth(0));
  const second = await boxOf(cards.nth(1));
  expect(Math.abs(first.y - second.y)).toBeLessThanOrEqual(1);
  expect(second.x).toBeGreaterThan(first.x + first.width - 1);
});
```

Pick the card locator by reading `ProjectCard.tsx` (it is a link wrapping the card); keep the
locator role- or structure-based, not class-based.

- [ ] **Step 2: Run, see FAIL** (cards stacked: second.y > first.y).
- [ ] **Step 3: Implement** `lg:grid-cols-2` on both grids; adjust the card's inner grid if needed.
- [ ] **Step 4: Run the layout spec; all pass.**
- [ ] **Step 5: Verify and commit.** `npm run check && npm run e2e`.
      `feat(projects): show project cards two across on laptop screens`

### Task 3: Phone tap targets

**Files:**

- Modify: `src/site-shell/SiteNav.tsx` (`NAV_LINK_CLASS`, brand link), `src/command-palette/CommandMenuButton.tsx`, `src/theme/ThemeToggle.tsx` (or the `icon-button` utility in `globals.css`), `src/site-shell/SiteFooter.tsx` (`FOOTER_LINK_CLASS`), `src/ui/FilterChips.tsx`, `src/app/not-found.tsx` links
- Test: `e2e/layout.spec.ts`

- [ ] **Step 1: Write the failing test**, at phone size, for every page target:

```ts
test(`${target.name} has tap targets at least 44px tall`, async ({ page }) => {
  await page.goto(target.url);
  const targets = page.locator(
    'nav[aria-label="Main"] :is(a, button), footer a, [role="group"] button, main ul a',
  );
  // build from visible boxes only (skip width 0, like visibleNavItemBoxes)
  // expect(box.height, `${await item.textContent()}`).toBeGreaterThanOrEqual(44) for each
});
```

Adjust the selector to what `FilterChips` and the 404 list actually render (read them). Do not
include links inside prose or cards; the spec names nav, footer, filter chips and 404 links.
Factor the "visible boxes" loop out of `visibleNavItemBoxes` into a shared `visibleBoxes(locator)`
used by both rules.

- [ ] **Step 2: Run, see FAIL** at phone (nav links ~22px, buttons ~30px).
- [ ] **Step 3: Implement.** `inline-flex min-h-11 items-center` (44px) on nav links, the brand
      link, footer links, chips, 404 links and the two icon buttons. Keep font sizes. Footer links: add
      horizontal padding only if the `·` separators then look cramped.
- [ ] **Step 4: Run the layout spec (all sizes); all pass, including no-overlap.**
- [ ] **Step 5: Verify and commit.** `npm run check && npm run e2e`.
      `fix(a11y): make phone tap targets at least 44px tall`

### Task 4: Visual fixes (backdrop, code scroll cue, heading gap)

**Files:**

- Modify: `src/command-palette/CommandPalette.tsx` (`overlayClassName`)
- Modify: `src/app/globals.css` (`.code-block pre`)
- Modify: `src/content/ContentPage.tsx` (h1 → content gap)

No new automated test: the spec assigns these to the visual review.

- [ ] **Step 1: Backdrop.** `bg-foreground/30` → `bg-black/40 dark:bg-black/60`. Check how dark
      mode is expressed in this project's Tailwind setup (`globals.css` `@custom-variant` or the
      `data-theme` rules) and use that variant; if none exists, set the overlay colour in CSS with the
      same light/dark rules as the colour tokens.
- [ ] **Step 2: Code scroll cue.** On `.code-block pre`, add the background-attachment
      "scroll shadows" (a `--code-bg` cover gradient with `background-attachment: local` over a
      right-edge shadow with `scroll`), so a fade shows only while code is hidden to the right.
- [ ] **Step 3: Heading gap.** Give the `ContentPage` h1 the same bottom spacing as other page
      headings (read the projects/blog page headers for the value) so the first list item no longer sits on it.
- [ ] **Step 4: Capture and look.** `npm run visual -- --grep "command-palette|post|now|uses"`;
      open `command-palette/laptop-dark.png`, `post/phone-light.png`, `now/laptop-light.png`. Expected:
      page dimmed, code fade visible, gap present.
- [ ] **Step 5: Verify and commit.** `npm run check && npm run e2e`.
      `fix(ui): dim the palette backdrop in dark mode, cue code scrolling, space page headings`

### Task 5: Visual review and PR

- [ ] **Step 1:** Run the `visual-review` skill on all 54 images. Issues 1, 2, 3, 4, 7 and 9 from
      `docs/design/visual-review-2026-12-26.md` should be gone; fix anything new this work caused
      (measurable → layout test first). Up to 3 rounds.
- [ ] **Step 2:** Update `docs/design/visual-review-2026-12-26.md` with a short "Fixed by the wider
      layout" note listing the fixed issue numbers, or save the new report alongside it.
- [ ] **Step 3:** `npm run check && npm run e2e`; push; open the PR with the visual review line.
