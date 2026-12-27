# Wider layout: design

Date: 2026-12-27. Piece 2 of the visual review work (piece 1: `2026-11-09-visual-review-design.md`).
Review copy: https://claude.ai/artifact/8F9W7KoKUxvcmQQPE2XwNt. Status: approach chosen in chat (wider column everywhere); builder check: nothing open; awaiting Moin's review.

## Why

On a laptop every page is a 680px column with more than half the screen empty. Moin noticed it by
eye and the first visual review (`docs/design/visual-review-2026-12-26.md`, issue 1) confirmed it
on all 27 laptop and wide screenshots. The site exists to help Moin get hired; a portfolio that
looks unfinished on the screen most recruiters use works against that.

The same review found other problems. The cheap ones that a visitor would notice are fixed here
too; the rest stay open.

## Goals

1. On laptop (1280px) and wide (1440px) screens, pages use the screen: one shared column of about
   1100px instead of 680px.
2. Reading stays comfortable: body text lines stay at about 65 characters even in the wider column.
3. Content that benefits from width spreads out: project cards sit two across on the home and
   projects pages from laptop width up.
4. Fix four cheap review issues:
   - **Phone tap targets** (issue 2): header buttons, footer links, filter chips and the 404
     links are at least 44px tall to tap.
   - **Dark-mode command menu backdrop** (issue 3): dims the page instead of turning it grey.
   - **Code blocks on phone** (issue 4): visibly scrollable, not silently clipped.
   - **`/now` and `/uses` heading gap** (issue 7): space between the heading and the list.
5. The measurable rules become layout tests in CI, each shown failing first.

## Non-goals

- Two-column layouts or sidebars (option 2 in chat), and a table of contents for posts.
- Changing the content, fonts, colours or the narrow phone and tablet layouts beyond the fixes above.
- The other 14 open review issues (hero name, active nav colour, palette details, archive table
  spacing, etc.). They stay listed in the review report for later.

## Anti-goals

- Long text lines across the whole wider column: that would make posts and case studies harder to
  read, which is worse than the empty space.
- Pages that no longer share one left edge (the existing layout test must keep passing).

## Approaches considered

| Approach                                                      | Trade-off                                                                                                       | Chosen                   |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------ |
| **1. Wider column everywhere** (~1100px), text capped at 65ch | One change in the shared column reaches every page; cheapest; consistent. Posts look similar, in a wider frame. | **Yes** (Moin picked it) |
| 2. Two columns on laptop (home side panel, post TOC)          | Uses the most screen, but each page needs its own layout; much more work                                        | No                       |
| 3. Wider only on home and projects                            | Pages would no longer share one frame width; nav and footer width would jump between pages                      | No                       |

## Design

### The column

- `page-column` (`src/app/globals.css`) max width goes from 680px to **1120px** (content about
  1088px after the 16px side padding). Nav, main and footer already use it, so all three widen
  together and keep one left edge.
- Phone (390) and tablet (768) are narrower than both widths, so they look the same as today.

### Text width

- Long-form text keeps its 65ch cap (`.article-prose p, li` already has it). Headings, lists and
  summaries elsewhere get the same cap where they would otherwise run the full width: hero intro
  (already 56ch), page intros, blog list summaries, project card summaries.
- Text blocks are **left-aligned** in the column, not centred, so they start on the shared left edge.
- Code blocks, diagrams, metric cards and the facts grid may use the full column width. _(Builder's
  call within that rule.)_

### Spreading out

- Project cards (home "featured" list and the projects page) show **two per row from 1024px**
  (Tailwind `lg`), one per row below. An odd last card stays in the left cell at half width.
  _(My call: keeps every card the same size.)_
- Blog list, experience list and archive table stay single lists; they simply get wider rows.

### The four fixes

| Issue                       | Fix                                                                                                                                                                                          |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phone tap targets           | Header ⌘K and theme buttons, footer links, filter chips and 404 links get a hit area at least 44px tall (padding or min-height), at all sizes. Visual size of the buttons may grow slightly. |
| Dark command menu backdrop  | The overlay is currently `bg-foreground/30`, which is light in dark mode. Use a black-based overlay (e.g. `black/40` light, `black/60` dark) so it always dims.                              |
| Code blocks on phone        | They already scroll sideways (`overflow-x: auto`); add a visible cue (a fade on the right edge while more is hidden, or an always-visible scrollbar). _(Builder's call which.)_              |
| `/now`, `/uses` heading gap | Space between the page heading and the first content block matches other pages (`ContentPage`).                                                                                              |

## Tests

New rules in `e2e/layout.spec.ts`, each written failing first, then made to pass:

1. **Uses the screen:** at laptop and wide, the `main` column's content box is at least 1000px wide.
2. **Readable lines:** on the post and case-study pages, a body paragraph is no wider than 70ch
   (measured in px against the paragraph's font size).
3. **Cards side by side:** on the projects page at laptop and wide, the first two project cards
   share a row (same top, different left).
4. **Tap targets:** at phone size, every link and button in the nav and footer, and the filter
   chips, has a box at least 44px tall.

Existing layout rules (no sideways scroll, shared left edge, no nav overlap) must keep passing. The
dark backdrop, code-scroll cue and heading gap are checked by the visual review, not by tests.

The visual checklist's laptop rule becomes concrete: "the main column is about 1100px; body text
stays at about 65 characters".

## Done when

- `npm run check` and `npm run e2e` pass, with the new rules shown red before the fix.
- The `visual-review` skill runs on all 54 screenshots; issues 1, 2, 3, 4, 7 and 9 are fixed,
  anything new is fixed or listed, and the PR carries the summary line.
