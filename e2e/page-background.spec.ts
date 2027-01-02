import { expect, type Locator, type Page, test } from "@playwright/test";

import { SCREEN_SIZES } from "../visual/targets";
import { BLOG_URL, PROJECTS_URL, ROOT_URL } from "./hosts";

// Software-rendered WebGL on a busy machine takes a while to start.
const START_TIMEOUT = 25_000;
const DARK_BRIGHTNESS = 125;

type Box = { x: number; y: number; width: number; height: number };

const PAGES_IN_ORBIT = [
  { name: "home page", url: `${ROOT_URL}/` },
  { name: "projects page", url: `${PROJECTS_URL}/` },
  { name: "case study", url: `${PROJECTS_URL}/adaptive-traffic-signal` },
];

// Next.js keeps the previous page in the document, hidden.
const background = (page: Page) =>
  page.getByTestId("page-background").filter({ visible: true });
const visibleStations = (page: Page) =>
  page.locator("[data-station]").filter({ visible: true });
const serversSpot = (page: Page) => page.locator('[data-station="servers"]');

async function expectBackground(page: Page, status: "animated" | "still") {
  await expect(background(page)).toHaveAttribute("data-status", status, {
    timeout: START_TIMEOUT,
  });
  // Past its fade-in, which would also count as movement.
  await expect(background(page)).toHaveCSS("opacity", "1");
}

async function openPage(page: Page, url: string, status: "animated" | "still") {
  await page.goto(url);
  await expectBackground(page, status);
}

async function expectEveryStationDrawn(page: Page) {
  for (const spot of await visibleStations(page).all()) {
    const station = await spot.getAttribute("data-station");
    await expectStationDrawn(page, await areaOf(page, spot), `${station}`);
  }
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
  await openPage(page, `${ROOT_URL}/`, "animated");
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

for (const { name, url } of PAGES_IN_ORBIT) {
  test(`visitors who prefer reduced motion get every station of the ${name}, standing still`, async ({
    page,
  }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await openPage(page, url, "still");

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
}

test("filtering the projects draws the station of the chosen one", async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await openPage(page, `${PROJECTS_URL}/`, "still");

  await page.getByRole("button", { name: "Machine learning" }).click();
  await expect(visibleStations(page)).toHaveCount(1);
  await expectEveryStationDrawn(page);
  const clip = await areaOf(page, visibleStations(page));
  const trafficStation = await darkPixels(page, clip);

  // One project again, in the same place: the page keeps its height, but not its station.
  await page.getByRole("button", { name: "AI", exact: true }).click();
  await expect(visibleStations(page)).toHaveAttribute(
    "data-station",
    "video-questions",
  );
  await expectEveryStationDrawn(page);
  expect(await darkPixels(page, clip)).not.toBe(trafficStation);
});

test("stations are drawn after moving between the projects and a case study", async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await openPage(page, `${PROJECTS_URL}/`, "still");

  await page
    .getByRole("article")
    .getByRole("link", { name: /GPTForVideo/ })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "GPTForVideo",
  );
  await expectBackground(page, "still");
  await expect(visibleStations(page)).toHaveCount(1);
  await expectEveryStationDrawn(page);

  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Things I've built",
  );
  await expectBackground(page, "still");
  await expect(visibleStations(page)).toHaveCount(4);
  await expectEveryStationDrawn(page);
});

test("the blog has a still sky and downloads no 3D code", async ({ page }) => {
  const scripts: string[] = [];
  page.on("response", async (response) => {
    if (response.request().resourceType() === "script") {
      scripts.push(await response.text());
    }
  });
  await page.goto(`${BLOG_URL}/`, { waitUntil: "networkidle" });

  await expect(page.getByTestId("still-sky")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(scripts.length).toBeGreaterThan(0);
  expect(scripts.filter((code) => code.includes("WebGLRenderer"))).toEqual([]);
});

test("the still sky follows a theme change", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await openPage(page, `${ROOT_URL}/`, "still");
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

for (const { name: pageName, url } of PAGES_IN_ORBIT) {
  for (const { name, width, height } of SCREEN_SIZES) {
    test(`every station has free space in the ${pageName} on a ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(url);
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
          .filter(
            ({ touchedText, isCutOff }) => touchedText.length || isCutOff,
          );
      });
      expect(problems).toEqual([]);
    });
  }
}
