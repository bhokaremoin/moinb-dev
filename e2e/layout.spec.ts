import { expect, type Locator, type Page, test } from "@playwright/test";

import { PAGES, SCREEN_SIZES } from "../visual/targets";

type Box = { x: number; y: number; width: number; height: number };

const PHONE_WIDTH = 390;
const LAPTOP_WIDTH = 1280;
const MIN_TAP_TARGET = 44;
// The column is 1120px; 1000 leaves room for the side padding.
const MIN_LAPTOP_COLUMN_WIDTH = 1000;
const MAX_LINE_CH = 70;
const LONG_FORM_PAGES = ["post", "case-study"];

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  expect(box, "element should be on the page").not.toBeNull();
  return box as Box;
}

/** The width of CSS's `ch` unit (the glyph "0") in the element's font. */
async function characterWidth(element: Locator) {
  return element.evaluate((node) => {
    const zero = document.createElement("span");
    zero.textContent = "0";
    node.append(zero);
    const width = zero.getBoundingClientRect().width;
    zero.remove();
    return width;
  });
}

function overlaps(a: Box, b: Box) {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

async function visibleBoxes(items: Locator) {
  const boxes: { label: string; box: Box }[] = [];
  for (const item of await items.all()) {
    const box = await item.boundingBox();
    // Items hidden at this size (e.g. "About" on a phone) have no box.
    if (box && box.width > 0) {
      boxes.push({ label: (await item.textContent()) ?? "", box });
    }
  }
  return boxes;
}

async function visibleNavItemBoxes(page: Page) {
  const items = page
    .getByRole("navigation", { name: "Main" })
    .locator("a, button");
  return (await visibleBoxes(items)).map(({ box }) => box);
}

function tapTargets(page: Page, pageName: string) {
  const targets = [
    'nav[aria-label="Main"] :is(a, button)',
    "footer a",
    '[role="group"] button',
  ];
  // The 404 page's ways back are a plain list of links.
  if (pageName === "not-found") targets.push("main ul a");
  return page.locator(targets.join(", "));
}

for (const size of SCREEN_SIZES) {
  test.describe(`${size.name} (${size.width}px)`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    for (const target of PAGES) {
      test(`${target.name} has no sideways scroll`, async ({ page }) => {
        await page.goto(target.url);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });

      test(`${target.name} starts its heading on the nav's left edge`, async ({
        page,
      }) => {
        await page.goto(target.url);

        const brand = await boxOf(
          page.getByRole("link", { name: "moinb.dev home" }),
        );
        const heading = await boxOf(page.locator("main h1").first());
        expect(Math.abs(heading.x - brand.x)).toBeLessThanOrEqual(1);
      });

      test(`${target.name} has no overlapping nav items`, async ({ page }) => {
        await page.goto(target.url);

        const boxes = await visibleNavItemBoxes(page);
        expect(boxes.length).toBeGreaterThanOrEqual(4);
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            expect(
              overlaps(boxes[i], boxes[j]),
              `nav items ${i} and ${j}`,
            ).toBe(false);
          }
        }
      });

      if (size.width <= PHONE_WIDTH) {
        test(`${target.name} has tap targets at least 44px tall`, async ({
          page,
        }) => {
          await page.goto(target.url);

          const targets = await visibleBoxes(tapTargets(page, target.name));
          expect(targets.length).toBeGreaterThanOrEqual(4);
          for (const { label, box } of targets) {
            expect(box.height, `"${label}"`).toBeGreaterThanOrEqual(
              MIN_TAP_TARGET,
            );
          }
        });
      }

      if (size.width >= LAPTOP_WIDTH) {
        test(`${target.name} uses the screen`, async ({ page }) => {
          await page.goto(target.url);

          const main = await boxOf(page.locator("main"));
          expect(main.width).toBeGreaterThanOrEqual(MIN_LAPTOP_COLUMN_WIDTH);
        });
      }

      if (target.name === "projects" && size.width >= LAPTOP_WIDTH) {
        test(`projects shows each card beside its station, on alternating sides`, async ({
          page,
        }) => {
          await page.goto(target.url);

          const cards = page.getByRole("main").getByRole("article");
          const stations = page.locator("[data-station]");
          for (const index of [0, 1]) {
            const card = await boxOf(cards.nth(index));
            const station = await boxOf(stations.nth(index));
            const [left, right] =
              index === 0 ? [card, station] : [station, card];
            expect(right.x).toBeGreaterThanOrEqual(left.x + left.width);
            expect(station.y).toBeLessThan(card.y + card.height);
            expect(card.y).toBeLessThan(station.y + station.height);
          }
        });
      }

      if (LONG_FORM_PAGES.includes(target.name)) {
        test(`${target.name} keeps body lines readable`, async ({ page }) => {
          await page.goto(target.url);

          const paragraph = page.locator(".article-prose > p").first();
          const width = (await boxOf(paragraph)).width;
          expect(width).toBeLessThanOrEqual(
            MAX_LINE_CH * (await characterWidth(paragraph)),
          );
        });
      }

      if (target.name === "post") {
        test(`post keeps callouts and code blocks to the text width`, async ({
          page,
        }) => {
          await page.goto(target.url);

          const maxWidth =
            MAX_LINE_CH *
            (await characterWidth(page.locator(".article-prose > p").first()));
          for (const block of [
            page.getByRole("note").first(),
            page.locator(".article-prose figure").first(),
          ]) {
            expect((await boxOf(block)).width).toBeLessThanOrEqual(maxWidth);
          }
        });
      }

      if (target.name === "case-study" && size.width >= LAPTOP_WIDTH) {
        test(`case-study station leaves the facts above the fold`, async ({
          page,
        }) => {
          await page.goto(target.url);

          const facts = await boxOf(page.locator("main dl"));
          expect(facts.y + facts.height).toBeLessThanOrEqual(size.height);
        });
      }
    }
  });
}
