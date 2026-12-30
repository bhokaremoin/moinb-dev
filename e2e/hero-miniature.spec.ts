import { expect, type Page, test } from "@playwright/test";

import { ROOT_URL } from "./hosts";

const waveButton = (page: Page) =>
  page.getByRole("button", { name: "Wave hello again" });
const greeting = (page: Page) =>
  page.getByText("Hi, I'm Jarvis, Moin's AI agent");
const miniature = (page: Page) =>
  page.getByRole("img", { name: /3D miniature of Jarvis/ });

// Software-rendered WebGL on a busy machine draws slowly, and the greeting runs on drawn frames.
const GREETING_TIMEOUT = 25_000;

test("the miniature says hello, goes back to work, and waves again on click", async ({
  page,
}) => {
  test.slow();
  await page.goto(`${ROOT_URL}/`);

  await expect(waveButton(page)).toBeVisible({ timeout: GREETING_TIMEOUT });
  await expect(greeting(page)).toHaveCSS("opacity", "1");
  await expect(greeting(page)).toHaveCSS("opacity", "0", {
    timeout: GREETING_TIMEOUT,
  });

  // Jarvis first finishes building the lab and turns round.
  await waveButton(page).click();
  await expect(greeting(page)).toHaveCSS("opacity", "1", {
    timeout: GREETING_TIMEOUT,
  });
});

test("the miniature keeps moving while it works", async ({ page }) => {
  test.slow();
  await page.goto(`${ROOT_URL}/`);
  await expect(waveButton(page)).toBeVisible({ timeout: GREETING_TIMEOUT });
  // The bubble also starts at 0, so wait for it to appear or its fade-in counts as movement.
  await expect(greeting(page)).toHaveCSS("opacity", "1");
  await expect(greeting(page)).toHaveCSS("opacity", "0", {
    timeout: GREETING_TIMEOUT,
  });

  // The sky moves behind the see-through miniature, which would also count as movement.
  await page.getByTestId("page-background").evaluate((canvas) => {
    canvas.style.visibility = "hidden";
  });
  const firstFrame = await miniature(page).screenshot();
  await expect
    .poll(async () => (await miniature(page).screenshot()).equals(firstFrame))
    .toBe(false);
});

test("visitors who prefer reduced motion get a still miniature", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${ROOT_URL}/`);

  await expect(miniature(page)).toHaveCSS("opacity", "1", {
    timeout: GREETING_TIMEOUT,
  });
  await expect(greeting(page)).toHaveCSS("opacity", "1");
  await expect(waveButton(page)).toHaveCount(0);

  const firstFrame = await miniature(page).screenshot();
  await page.waitForTimeout(500);
  expect((await miniature(page).screenshot()).equals(firstFrame)).toBe(true);
});

test("the hero still works when the browser has no WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(`${ROOT_URL}/`);

  await expect(miniature(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /See my work/ })).toBeVisible();
});

for (const { device, viewport } of [
  { device: "phone", viewport: { width: 390, height: 664 } },
  { device: "laptop", viewport: { width: 1280, height: 800 } },
]) {
  test(`the site menu stays clickable on a ${device} when the greeting scrolls under it`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(`${ROOT_URL}/`);
    await greeting(page).evaluate((bubble) =>
      window.scrollBy({
        top: bubble.getBoundingClientRect().top - 10,
        behavior: "instant",
      }),
    );
    const menu = page.getByRole("navigation", { name: "Main" });
    const menuBox = await menu.boundingBox();
    const greetingBox = await greeting(page).boundingBox();
    expect(greetingBox!.y).toBeLessThan(menuBox!.y + menuBox!.height);

    const coveredItems = await menu.evaluate((nav) =>
      [...nav.querySelectorAll("a, button")]
        .filter((item) => item.getClientRects().length > 0)
        .filter((item) => {
          const { left, top, width, height } = item.getBoundingClientRect();
          const topmost = document.elementFromPoint(
            left + width / 2,
            top + height / 2,
          );
          return !item.contains(topmost);
        })
        .map((item) => item.textContent),
    );
    expect(coveredItems).toEqual([]);
  });
}
