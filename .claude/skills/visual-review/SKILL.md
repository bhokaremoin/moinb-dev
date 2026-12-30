---
name: visual-review
description: Use before opening a PR that changes anything visible on the site (pages, components, styles, content layout). Screenshots the major pages, reviews every image against the visual checklist, fixes issues and re-checks.
---

# Visual review

Screenshots come from `npm run visual` (production build, `*.moinb.localhost:3200`) and land in
`visual-output/<page>/<size>-<theme>.png`, plus `home/<size>-<theme>-screen-<n>.png` for each screenful
of the home page, whose background only shows in those. The definition of correct is
`docs/design/visual-checklist.md`; read it fully before reviewing.

## 1. Capture

- Shared layout or styles changed (`src/app/globals.css`, `src/app/layout.tsx`, `src/site-shell/`,
  `src/ui/`): full run. `rm -rf visual-output && npm run visual`.
- Otherwise capture only the affected pages: `npm run visual -- --grep "<page>"` (page names are in
  `visual/targets.ts`).
- If the run fails, stop and report the failure. Never review a partial set.

## 2. Review

Open every image in scope with the Read tool. For each, answer every checklist question that
applies. Compare against the approved demo when judging the intended look. You may report "clean"
only after opening every image in scope.

## 3. Report

Write `visual-output/report.md`:

    # Visual review, round <n>
    | Image | Verdict | Issues |
    |---|---|---|
    | home/laptop-light.png | pass | |
    | projects/wide-light.png | issues | Alignment: cards start 24px right of the heading |

Each issue names the checklist item it breaks and where on the page it is.

## 4. Fix and repeat

- Fix each issue. If the rule behind it is measurable (a size, an overlap, an alignment), first add
  a failing test to `e2e/layout.spec.ts`, then fix (superpowers:test-driven-development).
- Re-capture the affected pages and review again as a new round.
- Stop after 3 rounds. List what remains for the user instead of continuing.

## 5. Hand-off

Add a line to the PR description:

    Visual review: <rounds> round(s), <n> images reviewed, <k> issues fixed, open: <none | list>.
