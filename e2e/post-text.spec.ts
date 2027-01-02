import { expect, test, type Locator } from "@playwright/test";

import { BLOG_URL } from "./hosts";

const POST_URL = `${BLOG_URL}/rest-to-trpc`;

async function verticalGap(upper: Locator, lower: Locator) {
  const upperBox = (await upper.boundingBox())!;
  const lowerBox = (await lower.boundingBox())!;
  return lowerBox.y - (upperBox.y + upperBox.height);
}

test("paragraphs, tables and quotes in a post are kept apart", async ({
  page,
}) => {
  await page.goto(POST_URL);
  const firstParagraph = page.getByText("The two setups side by side");
  const secondParagraph = page.getByText("Most of the difference is code");
  const table = page.getByRole("table");
  const quote = page.getByRole("blockquote");

  expect(
    await verticalGap(firstParagraph, secondParagraph),
  ).toBeGreaterThanOrEqual(12);
  expect(await verticalGap(secondParagraph, table)).toBeGreaterThanOrEqual(12);
  expect(await verticalGap(table, quote)).toBeGreaterThanOrEqual(12);
});

test("a post without headings starts below its date line", async ({ page }) => {
  await page.goto(`${BLOG_URL}/structured-clone`);
  const dateLine = page.getByText("1 min read");
  const text = page.getByText("deep-copies objects");

  expect(await verticalGap(dateLine, text)).toBeGreaterThanOrEqual(24);
});

test("table columns don't touch each other", async ({ page }) => {
  await page.goto(POST_URL);

  const cell = page.getByRole("cell", { name: "Copied by hand" });
  await expect(cell).not.toHaveCSS("padding-right", "0px");
  await expect(cell).not.toHaveCSS("border-bottom-width", "0px");
});

test("a wide table scrolls inside its own box on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(POST_URL);
  await expect(page.getByRole("table")).toBeVisible();

  const pageOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(pageOverflow).toBe(0);
});
