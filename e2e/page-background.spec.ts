import { expect, type Locator, type Page, test } from "@playwright/test";

import { SCREEN_SIZES } from "../visual/targets";
import { ROOT_URL } from "./hosts";

// Software-rendered WebGL on a busy machine takes a while to start.
const START_TIMEOUT = 25_000;
const DARK_BRIGHTNESS = 125;

type Box = { x: number; y: number; width: number; height: number };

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

/** Scrolls a station to the middle and returns the part of the window it fills. */
async function areaOf(page: Page, spot: Locator) {
  await spot.evaluate((element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await page.waitForTimeout(300);
  return (await spot.boundingBox())!;
}

/**
 * Which pixels are dark, as a row of 0s and 1s. By day the sky is bright, so this sees the stations
 * (and the thin cable), and nothing that moves behind them.
 */
async function darkPixels(page: Page, clip: Box) {
  const picture = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(
    async ({ source, darkest }) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      let pixels = "";
      for (let at = 0; at < data.length; at += 4) {
        const brightness = (data[at] + data[at + 1] + data[at + 2]) / 3;
        pixels += brightness < darkest ? "1" : "0";
      }
      return pixels;
    },
    { source: `data:image/png;base64,${picture}`, darkest: DARK_BRIGHTNESS },
  );
}

/** A slow machine draws the station a while after the scroll that brings it into the window. */
async function expectStationDrawn(page: Page, clip: Box, station: string) {
  await expect
    .poll(
      async () => {
        const pixels = await darkPixels(page, clip);
        return pixels.replaceAll("0", "").length / pixels.length;
      },
      { message: `${station} is drawn`, timeout: START_TIMEOUT },
    )
    .toBeGreaterThan(0.05);
}

test("the stations keep moving", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ colorScheme: "light" });
  await openHome(page, "animated");
  const { x, y, width, height } = await areaOf(page, serversSpot(page));
  // The cable, whose light moves too, reaches the station on its left side.
  const clip = { x: x + width / 2, y, width: width / 2, height };

  await expectStationDrawn(page, clip, "servers");

  const firstFrame = await darkPixels(page, clip);
  await expect
    .poll(async () => (await darkPixels(page, clip)) === firstFrame, {
      timeout: START_TIMEOUT,
    })
    .toBe(false);
});

test("visitors who prefer reduced motion get every station, standing still", async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await openHome(page, "still");

  for (const spot of await page.locator("[data-station]").all()) {
    const station = await spot.getAttribute("data-station");
    const clip = await areaOf(page, spot);
    await expectStationDrawn(page, clip, `${station}`);

    const firstFrame = await page.screenshot({ clip });
    await page.waitForTimeout(300);
    const nextFrame = await page.screenshot({ clip });
    expect(nextFrame.equals(firstFrame), `${station} is still`).toBe(true);
  }
});

test("the still sky follows a theme change", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await openHome(page, "still");
  // Nothing but the drawing may change inside the spot.
  const clip = await areaOf(page, serversSpot(page));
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
