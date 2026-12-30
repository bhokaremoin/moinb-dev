import { expect, type Page, test } from "@playwright/test";

import { SCREEN_SIZES } from "../visual/targets";
import { ROOT_URL } from "./hosts";

// Software-rendered WebGL on a busy machine takes a while to start.
const START_TIMEOUT = 25_000;

const background = (page: Page) => page.getByTestId("page-background");
const serversSpot = (page: Page) => page.locator('[data-station="servers"]');

async function openHome(page: Page, status: "animated" | "still") {
  await page.goto(`${ROOT_URL}/`);
  await expect(background(page)).toHaveAttribute("data-status", status, {
    timeout: START_TIMEOUT,
  });
  // Past its fade-in, which would also count as movement.
  await expect(background(page)).toHaveCSS("opacity", "1");
}

/** Scrolls the servers station to the middle and returns the part of the window it fills. */
async function serversArea(page: Page) {
  await serversSpot(page).evaluate((spot) =>
    spot.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  return (await serversSpot(page).boundingBox())!;
}

test("the stations keep moving", async ({ page }) => {
  test.slow();
  await openHome(page, "animated");
  const clip = await serversArea(page);

  const firstFrame = await page.screenshot({ clip });
  await expect
    .poll(async () => (await page.screenshot({ clip })).equals(firstFrame), {
      timeout: START_TIMEOUT,
    })
    .toBe(false);
});

test("visitors who prefer reduced motion get still stations", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openHome(page, "still");
  const clip = await serversArea(page);
  await page.waitForTimeout(300);

  const firstFrame = await page.screenshot({ clip });
  await page.waitForTimeout(500);
  expect((await page.screenshot({ clip })).equals(firstFrame)).toBe(true);

  await background(page).evaluate((canvas) => {
    canvas.style.visibility = "hidden";
  });
  expect((await page.screenshot({ clip })).equals(firstFrame)).toBe(false);
});

test("the still sky follows a theme change", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await openHome(page, "still");
  // Nothing but the drawing may change inside the spot.
  const clip = await serversArea(page);
  await page.waitForTimeout(300);
  const night = await page.screenshot({ clip });

  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });

  await expect
    .poll(async () => (await page.screenshot({ clip })).equals(night))
    .toBe(false);
});

test("the page is complete without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(`${ROOT_URL}/`);

  await expect(background(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "LinkedIn" })).toBeVisible();
});

for (const { name, width, height } of SCREEN_SIZES) {
  test(`every station has free space in the page on a ${name}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`${ROOT_URL}/`);
    await expect(page.locator("[data-station]").first()).toBeVisible();

    const problems = await page.evaluate(() => {
      const texts: { text: string; box: DOMRect }[] = [];
      const walker = document.createTreeWalker(
        document.querySelector("main")!,
        NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        for (const box of range.getClientRects()) {
          texts.push({ text: walker.currentNode.textContent!, box });
        }
      }
      return [...document.querySelectorAll<HTMLElement>("[data-station]")]
        .map((spot) => {
          const area = spot.getBoundingClientRect();
          const touched = texts.filter(
            ({ box }) =>
              box.left < area.right &&
              box.right > area.left &&
              box.top < area.bottom &&
              box.bottom > area.top,
          );
          return {
            station: spot.dataset.station,
            touchedText: touched.map(({ text }) => text),
            isCutOff:
              area.width === 0 || area.left < 0 || area.right > innerWidth,
          };
        })
        .filter(({ touchedText, isCutOff }) => touchedText.length || isCutOff);
    });
    expect(problems).toEqual([]);
  });
}
