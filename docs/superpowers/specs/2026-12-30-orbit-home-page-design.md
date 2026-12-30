# The home page as one place: design

Date: 2026-12-30. Replaces the first 3D background on `feat/page-background` (a graphics card and a
rocket pinned to two sections).
Prototype: https://claude.ai/artifact/4MRbffJQmGkpfFJ6rS2Hxd. Status: approved on 2026-12-30
with three additions: a station for each featured project (four to five of them), a palette check, and Jarvis
working inside a space station instead of on a floating floor.

## Why

Moin's feedback on the first version: objects were hand-placed on a blank page, too big, not aligned,
didn't appear while scrolling, and didn't feel connected to the page. Moin wants a dynamic, space-like or
AI-like background with small 3D objects and holograms, smooth scrolling, and a page and animation that
feel like one thing. The page's appearance may change to get there; its text may not.

## Goals

1. The background is a place, not a flat colour, and it is visible at every scroll position.
2. The 3D is tied to the content: each stop belongs to a job, project or section, and stays aligned.
3. One idea joins it all: Jarvis builds in a lab in orbit, and the work travels down a cable to launch.
4. Scrolling stays smooth and text stays easy to read, on laptop and phone, in both themes.

Non-goals: changing the text, Jarvis or the hero's story; sound; a loading screen; taking over the
scroll wheel; 3D on the other pages; the Jarvis chat.

Anti-goals: neon everywhere, big objects, anything that competes with the text.

## What the research showed

Sixteen sites were opened and scrolled; fourteen could be judged (igloo.inc, activetheory.net, lusion.co,
oryzo.ai, emotion-agency.com, Shopify Editions Spring '26, hubtown.co.in, sleep-well-creatives.com,
starcloud.com, about.senbuzy.com, unseen.co, linear.app, mont-fort.com, bruno-simon.com). x.ai blocked the
visit and brand.ivress.co.jp never finished loading.

- The connected ones have one world, one light and two or three colours (Igloo, Hubtown, Montfort).
- Hubtown joins its sections with a line of light that runs from scene to scene.
- Starcloud keeps text plain and large over a dark scene; the objects sit beside it, never under it.
- Several hide content behind a loading or "enter" screen. A recruiter won't wait, so we don't.

## Approaches

1. **One world behind the real page (chosen).** The scene is laid out from the page's own positions, so a
   stop stays beside its job. Text stays normal HTML: fast, searchable, accessible.
2. **Full 3D site**, text included, like Igloo. Most striking, but slow to load, hard to read on phones and
   bad for search. Wrong for a site whose job is getting Moin hired.
3. **Pre-rendered video tied to scroll.** Film quality, but a heavy download, no day and night switch, and it
   can't follow the text when the layout changes.

## The design

**Sky.** One full-window shader draws the sky, a faint nebula, and a planet with an atmosphere. Its edge
shows at the foot of the hero, sinks away while you read, and rises behind Contact as the sun comes up.

**Cable.** Starts under Jarvis's lab, passes every stop and ends at the rocket. It lights up to the
visitor's reading position; pulses and small pods travel along it.

**Jarvis's lab** is a space station: the lab's floor, desk and equipment stay, under a domed roof with an antenna,
between two docked modules. A beam behind the roof carries eight large solar panels, four on each side, that turn
slowly together. The front is cut away so visitors look in, and the camera fits the whole station at every size.

**Stops.** Small eight-sided platforms, the same shape as Jarvis's floor. The page keeps an empty spot for each
one (`StationSpot`), and the scene measures those spots and draws into them. That is what keeps stations off the
text at every size, and why a new project needs only a `station` line in its file.

| Beside                          | Station           | Shows                                                    |
| ------------------------------- | ----------------- | -------------------------------------------------------- |
| BrowserStack                    | `visual-testing`  | copies of a web page being compared                      |
| SuperAGI, engineer              | `servers`         | server racks whose lights follow the work                |
| SuperAGI, intern                | `graphics-card`   | a graphics card opening up                               |
| DevUtility                      | `clipboard`       | keys that each bring a copied card out of the pile       |
| AskGPT                          | `video-questions` | a video, its sound, then a question and its answer       |
| Adaptive Traffic Signal         | `traffic`         | a junction whose signals let one road go, then the other |
| A project without its own scene | `website`         | a web page building itself                               |
| Latest writing                  | `language-model`  | signals passing through the layers of a model            |
| Contact                         | `launch`          | the rocket, launching after about 3 seconds in view      |

Featured projects are rows with the card and the station on alternating sides, so the cable winds between them.
On phones the station stands above its card, and the cable runs outside the right edge past long text.

**Depth.** 100px = 1 unit at depth 0. The camera moves with the scroll position, so depth 0 scrolls exactly with
the text and the stars behind it lag. The pointer shifts the camera a little; a skewed
projection keeps depth 0 still, so alignment holds.

**Page appearance.** Same text and order. Changes: night and day colours, larger section headings in the
display font instead of small capitals, more space between sections, translucent cards and menu, hero
fills the first screen, featured projects one per row beside their stations, a narrower
contact box beside the rocket.

**Themes.** Dark is night, light is the same place by day. The toggle fades between them.

| Token      | Night     | Day       |
| ---------- | --------- | --------- |
| `--bg`     | `#070b1a` | `#e4ecf8` |
| `--fg`     | `#ebeffa` | `#101733` |
| `--muted`  | `#a9b3cf` | `#465070` |
| `--accent` | `#9db0ff` | `#2743c4` |

All colours are in `docs/design/visual-checklist.md`. The lowest text contrast against any flat colour in the
palette is 5.5:1 (AA asks for 4.5:1).

## Limits and fallbacks

- three.js still loads through `import()`; the page is complete before it arrives. A CSS gradient in the sky's
  colours shows first, so there is no flash.
- Reduced motion: a still scene, placed the same way. No WebGL: the CSS gradient.
- No graphics card: 39 frames a second in the prototype, measured in headless Chromium at 1280x800. The real
  build must also keep the main thread free: draw the sky at low resolution, rest between frames.
- With a graphics card: 16.7 ms median and 19.3 ms worst frame while scrolling at 1440x900.
- Text contrast must meet WCAG AA against the brightest sky it can cross, including the day planet behind
  the footer.
- Two canvases run on the first screen (Jarvis and the world). Pause Jarvis once off screen, as today.

## Decided

- First visit follows the visitor's system theme, as before.
- Other pages take the new colours only.
