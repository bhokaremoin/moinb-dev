# Visual checklist

What "looks correct" means for moinb.dev. The `visual-review` skill answers every question below
for every screenshot. The reference for the intended look is the approved demo:
https://claude.ai/artifact/Lx4txZYZjSSnisU2EE9Fez. Colour values come from `src/app/globals.css`;
if they change there, change them here.

## Colour

| Token           | Light     | Dark      | Used for                       |
| --------------- | --------- | --------- | ------------------------------ |
| `--bg`          | `#e4ecf8` | `#070b1a` | page background                |
| `--surface`     | `#ffffff` | `#111938` | cards, palette, raised areas   |
| `--fg`          | `#101733` | `#ebeffa` | body text, headings            |
| `--muted`       | `#465070` | `#a9b3cf` | secondary text, nav links      |
| `--line`        | `#c5d1ea` | `#273261` | borders, dividers              |
| `--accent`      | `#2743c4` | `#9db0ff` | links, focus rings, active nav |
| `--accent-soft` | `#d6e0f8` | `#182350` | tag and highlight backgrounds  |
| `--code-bg`     | `#f1f5fc` | `#0c1230` | code blocks                    |

- Does every colour on the page come from this table (no stray greys, pure black or pure white)?
  The hero miniature, the sky and the stations are illustrations with their own colours.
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
  Every job and featured project has its own station, joined by the cable; stations never touch text.
  Text stays easy to read over the sky and the planet, by day and by night.
- **now / uses:** easy to scan; the page heading says what the page is.
- **projects:** each project's name, one-line summary and stack are scannable, with its station beside it
  (above it on phones); the cable crosses no text.
- **case-study:** the station stands beside the title and the cable does not cross it; the title, summary and key facts come before the long text.
- **blog:** post titles and dates are scannable; the newest is first.
- **post:** comfortable reading width; code blocks are readable and don't overflow.
- **not-found:** says the page is missing and offers clear ways back.
- **command-palette:** clearly sits above the page; the input and results are readable.
