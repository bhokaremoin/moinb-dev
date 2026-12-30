import { expect, type Page, test } from "@playwright/test";

import { ROOT_URL } from "../e2e/hosts";
import { PAGES, type PageTarget, SCREEN_SIZES, type Theme } from "./targets";

const OUTPUT_DIR = "visual-output";
const PAGES_WITH_FIXED_BACKGROUND = [
  "home",
  "projects",
  "case-study",
  "blog",
  "post",
];

async function openWithTheme(page: Page, target: PageTarget, theme: Theme) {
  // The cookie is how a returning visitor's choice arrives; the head script applies it before paint.
  await page
    .context()
    .addCookies([{ name: "theme", value: theme, url: target.url }]);
  const response = await page.goto(target.url);
  expect(response?.status(), `${target.url} returned the wrong status`).toBe(
    target.expectedStatus,
  );
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await page.evaluate(() => document.fonts.ready);
}

/** The miniature loads only once it is on screen, which on phones means after scrolling. */
async function waitForMiniature(page: Page) {
  await page
    .getByRole("img", { name: /3D miniature of Jarvis/ })
    .scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("button", { name: "Wave hello again" }),
  ).toBeVisible({ timeout: 20_000 });
  // Let the intro finish, so the desk and monitors are in the picture.
  await page.waitForTimeout(8000);
  await page.evaluate(() => window.scrollTo(0, 0));
}

/** The background stays fixed to the window, so a full-page picture shows only its first screen. */
async function captureEveryScreen(page: Page, pathWithoutNumber: string) {
  const { screenCount, screenHeight } = await page.evaluate(() => ({
    screenCount: Math.ceil(
      document.documentElement.scrollHeight / window.innerHeight,
    ),
    screenHeight: window.innerHeight,
  }));
  for (let screen = 0; screen < screenCount; screen++) {
    await page.evaluate(
      (top) => window.scrollTo({ top, behavior: "instant" }),
      screen * screenHeight,
    );
    // The sky and the cable catch up with the scroll position.
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${pathWithoutNumber}-${screen + 1}.png` });
  }
}

for (const size of SCREEN_SIZES) {
  test.describe(size.name, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    for (const theme of size.themes) {
      for (const target of PAGES) {
        test(`${target.name} ${theme}`, async ({ page }) => {
          await openWithTheme(page, target, theme);
          if (target.name === "home") {
            test.slow();
            await waitForMiniature(page);
          }
          if (["projects", "case-study"].includes(target.name)) {
            test.slow();
            await expect(page.getByTestId("page-background")).toHaveAttribute(
              "data-status",
              "animated",
              { timeout: 20_000 },
            );
          }
          await page.screenshot({
            path: `${OUTPUT_DIR}/${target.name}/${size.name}-${theme}.png`,
            fullPage: true,
            animations: "disabled",
          });
          if (PAGES_WITH_FIXED_BACKGROUND.includes(target.name)) {
            await captureEveryScreen(
              page,
              `${OUTPUT_DIR}/${target.name}/${size.name}-${theme}-screen`,
            );
          }
        });
      }

      test(`command-palette ${theme}`, async ({ page }) => {
        await openWithTheme(
          page,
          { name: "home", url: `${ROOT_URL}/`, expectedStatus: 200 },
          theme,
        );
        // The button only works once React has hydrated.
        await page.waitForLoadState("networkidle");
        await page.getByRole("button", { name: "Open command menu" }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        // An overlay: the viewport is what a visitor sees, not the full page behind it.
        await page.screenshot({
          path: `${OUTPUT_DIR}/command-palette/${size.name}-${theme}.png`,
          animations: "disabled",
        });
      });
    }
  });
}
