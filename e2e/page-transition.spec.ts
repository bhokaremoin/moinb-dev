import { expect, type Page, test } from "@playwright/test";

import { BLOG_URL, PROJECTS_URL } from "./hosts";

type Box = { x: number; y: number; width: number; height: number };

const TEXT_BRIGHTNESS = 110;

/** Holds the page change just before its end, when the new page covers the most. */
async function holdPageChange(page: Page) {
  await page.waitForFunction(() => {
    const changes = document
      .getAnimations()
      .filter(({ effect }) =>
        (effect as KeyframeEffect).pseudoElement?.startsWith(
          "::view-transition",
        ),
      );
    for (const change of changes) {
      change.pause();
      change.currentTime = Number(change.effect!.getTiming().duration) - 1;
    }
    return changes.length > 0;
  });
}

/** How many pixels are as dark as the text, which is dark on a bright page by day. */
async function countTextPixels(page: Page, clip: Box) {
  const picture = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(
    async ({ source, darkest }) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      let count = 0;
      for (let at = 0; at < data.length; at += 4) {
        const brightness = (data[at] + data[at + 1] + data[at + 2]) / 3;
        if (brightness < darkest) count++;
      }
      return count;
    },
    { source: `data:image/png;base64,${picture}`, darkest: TEXT_BRIGHTNESS },
  );
}

for (const { section, url, linkName } of [
  { section: "projects", url: `${PROJECTS_URL}/`, linkName: /GPTForVideo/ },
  { section: "blog", url: `${BLOG_URL}/`, linkName: /REST to tRPC/ },
]) {
  test(`the menu and footer stay visible while a ${section} page opens`, async ({
    page,
  }) => {
    // Tall enough to show the footer without scrolling, before and after.
    await page.setViewportSize({ width: 1280, height: 3000 });
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(url, { waitUntil: "networkidle" });

    await page.getByRole("main").getByRole("link", { name: linkName }).click();
    await holdPageChange(page);
    const logo = { x: 90, y: 10, width: 110, height: 36 };
    const footerText = { x: 90, y: 2930, width: 300, height: 60 };
    const during = {
      logo: await countTextPixels(page, logo),
      footer: await countTextPixels(page, footerText),
    };

    await page.evaluate(() =>
      document.getAnimations().forEach((change) => change.finish()),
    );
    await page.waitForTimeout(300);
    expect(during.logo).toBeGreaterThan(
      (await countTextPixels(page, logo)) / 2,
    );
    expect(during.footer).toBeGreaterThan(
      (await countTextPixels(page, footerText)) / 2,
    );
  });
}
