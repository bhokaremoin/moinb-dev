import { expect, type Page, test } from "@playwright/test";

import { ROOT_URL } from "./hosts";

// Software-rendered WebGL on a busy machine takes a while to start.
const START_TIMEOUT = 25_000;

const background = (page: Page) => page.getByTestId("page-background");

/** Scrolls the experience to the middle and returns the empty area beside its text. */
async function areaBesideExperience(page: Page) {
  const experience = page.getByRole("region", { name: "Experience" });
  await experience.evaluate((section) =>
    section.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const box = (await experience.boundingBox())!;
  return { x: box.x + 800, y: box.y + 100, width: 300, height: 300 };
}

test("the graphics card behind the experience keeps moving", async ({
  page,
}) => {
  test.slow();
  await page.goto(`${ROOT_URL}/`);
  await expect(background(page)).toHaveAttribute("data-status", "animated", {
    timeout: START_TIMEOUT,
  });
  const clip = await areaBesideExperience(page);
  // Past its fade-in, which would also count as movement.
  await expect(background(page)).toHaveCSS("opacity", "0.55");

  const firstFrame = await page.screenshot({ clip });
  await expect
    .poll(async () => (await page.screenshot({ clip })).equals(firstFrame), {
      timeout: START_TIMEOUT,
    })
    .toBe(false);
});

test("visitors who prefer reduced motion get a still background", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${ROOT_URL}/`);
  await expect(background(page)).toHaveAttribute("data-status", "still", {
    timeout: START_TIMEOUT,
  });
  const clip = await areaBesideExperience(page);
  await page.waitForTimeout(300);

  const firstFrame = await page.screenshot({ clip });
  await page.waitForTimeout(500);
  expect((await page.screenshot({ clip })).equals(firstFrame)).toBe(true);

  await background(page).evaluate((canvas) => {
    canvas.style.visibility = "hidden";
  });
  expect((await page.screenshot({ clip })).equals(firstFrame)).toBe(false);
});

test("the page is complete without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(`${ROOT_URL}/`);

  await expect(background(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "LinkedIn" })).toBeVisible();
});
