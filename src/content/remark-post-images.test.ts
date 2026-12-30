// @vitest-environment node
import type { Image, Paragraph, PhrasingContent, Root } from "mdast";
import { describe, expect, it } from "vitest";

import { remarkPostImages } from "./remark-post-images";

const POST_PATH = "content/sample-posts/rest-to-trpc.mdx";
const editorImage: Image = {
  type: "image",
  url: "./images/rest-to-trpc/editor.webp",
  alt: "An editor window",
};

async function transform(...children: PhrasingContent[]): Promise<Root> {
  const paragraph: Paragraph = { type: "paragraph", children };
  const tree: Root = { type: "root", children: [paragraph] };
  await remarkPostImages()(tree, { path: POST_PATH });
  return tree;
}

describe("remarkPostImages", () => {
  it("adds the image's real size, so the page doesn't jump while it loads", async () => {
    const tree = await transform({ ...editorImage });

    expect(tree.children[0]).toMatchObject({
      data: { hProperties: { width: 1200, height: 640 } },
    });
  });

  it("lifts images out of their paragraph, because a figure can't sit inside one", async () => {
    const tree = await transform(
      { ...editorImage },
      { type: "text", value: "\n" },
      { ...editorImage },
    );

    expect(tree.children.map((node) => node.type)).toEqual(["image", "image"]);
  });

  it("leaves paragraphs without images alone", async () => {
    const tree = await transform({ type: "text", value: "Just words" });

    expect(tree.children[0].type).toBe("paragraph");
  });

  it("rejects an image without alt text", async () => {
    await expect(transform({ ...editorImage, alt: "" })).rejects.toThrow(
      "needs alt text",
    );
  });

  it("rejects an image in the middle of a sentence", async () => {
    await expect(
      transform({ type: "text", value: "Look: " }, { ...editorImage }),
    ).rejects.toThrow("needs its own paragraph");
  });

  it("rejects an image hosted elsewhere, which could disappear", async () => {
    await expect(
      transform({ ...editorImage, url: "https://example.com/a.png" }),
    ).rejects.toThrow("must be stored next to the post");
  });
});
