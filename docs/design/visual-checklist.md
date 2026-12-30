# Visual checklist

What "looks correct" means for moinb.dev. The `visual-review` skill answers every question below
for every screenshot. The reference for the intended look is the approved demo:
https://claude.ai/artifact/Lx4txZYZjSSnisU2EE9Fez. Colour values come from `src/app/globals.css`;
if they change there, change them here.

## Colour

| Token           | Light     | Dark      | Used for                       |
| --------------- | --------- | --------- | ------------------------------ |
| `--bg`          | `#f7f8fa` | `#0f1115` | page background                |
| `--surface`     | `#ffffff` | `#161920` | cards, palette, raised areas   |
| `--fg`          | `#14161c` | `#e8eaf0` | body text, headings            |
| `--muted`       | `#5d6472` | `#949bab` | secondary text, nav links      |
| `--line`        | `#e3e6ec` | `#262a33` | borders, dividers              |
| `--accent`      | `#2b47c9` | `#8fa3ff` | links, focus rings, active nav |
| `--accent-soft` | `#e8ecfb` | `#1c2340` | tag and highlight backgrounds  |
| `--code-bg`     | `#f0f2f6` | `#1a1d25` | code blocks                    |

- Does every colour on the page come from this table (no stray greys, pure black or pure white)?
  The hero miniature and the 3D objects in the background are illustrations with their own colours.
- Is the accent used only for links, focus rings, the active nav item and small highlights?
- Is all text clearly readable against its background (WCAG AA: 4.5:1 body, 3:1 large text)?

## Dark mode

- Is there no light patch anywhere (code blocks, cards, inputs, the palette, embedded images)?
- Are icons and borders still visible against the dark background?

## Alignment

- Do the nav, the page heading, the body content and the footer start on the same left edge?
- Do cards, list items and images in one column line up on both edges?
- Is anything visibly off by a few pixels from its neighbours?

## Spacing

- Is the vertical gap between sections consistent down the page?
- Are gaps between items in a list or grid equal?
- Is anything cramped against an edge or another element, or separated by an odd double gap?

## Typography

- Are body text lines roughly 45–80 characters long?
- Is the heading hierarchy clear (page title > section heading > item title > body)?
- Do headings avoid a single orphaned word on their last line where a small change would fix it?

## Per screen size

- **Phone (390px):** no sideways scroll; tap targets at least 44px; nothing cut off.
- **Tablet (768px):** the layout uses the extra width instead of looking like a stretched phone.
- **Laptop (1280px) and wide (1440px):** the main column is about 1100px; body text stays at
  about 65 characters a line; project cards sit two across.

## Each page's purpose

- **home:** name, role and the call to action are visible without scrolling on a laptop.
  The miniature is not cut off, and its speech bubble does not cover its face.
  The background objects stay dimmed behind the content and never make text hard to read.
- **now / uses:** easy to scan; the page heading says what the page is.
- **projects:** each project's name, one-line summary and stack are scannable side by side.
- **case-study:** the title, summary and key facts come before the long text.
- **blog:** post titles and dates are scannable; the newest is first.
- **post:** comfortable reading width; code blocks are readable and don't overflow.
- **not-found:** says the page is missing and offers clear ways back.
- **command-palette:** clearly sits above the page; the input and results are readable.
