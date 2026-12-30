import { expect, test } from "@playwright/test";

import { BLOG_URL } from "./hosts";

const POST_URL = `${BLOG_URL}/rest-to-trpc`;
const DIAGRAM_TITLE = "How a request reached the API during the migration";

test("a post's image loads on the blog's own host", async ({ page }) => {
  await page.goto(POST_URL);
  const image = page.getByRole("img", { name: /An editor window/ });
  await image.scrollIntoViewIfNeeded();

  await expect
    .poll(() =>
      image.evaluate((element) => (element as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
});

for (const theme of ["light", "dark"] as const) {
  test(`a diagram uses the site's colours in ${theme} mode`, async ({
    page,
  }) => {
    await page
      .context()
      .addCookies([{ name: "theme", value: theme, url: POST_URL }]);
    await page.goto(POST_URL);

    const label = page
      .getByRole("img", { name: DIAGRAM_TITLE })
      .getByText("React app");
    const textColor = await page
      .locator("body")
      .evaluate((body) => getComputedStyle(body).color);
    await expect(label).toHaveCSS("fill", textColor);
  });
}

test("a wide diagram scrolls inside its own box on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(POST_URL);

  const diagram = page.getByRole("img", { name: DIAGRAM_TITLE });
  const { boxOverflow, pageOverflow } = await diagram.evaluate((box) => ({
    boxOverflow: box.scrollWidth - box.clientWidth,
    pageOverflow:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  }));
  expect(boxOverflow).toBeGreaterThan(0);
  expect(pageOverflow).toBe(0);
});
