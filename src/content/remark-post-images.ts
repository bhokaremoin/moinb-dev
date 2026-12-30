import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import type { Image, Paragraph, PhrasingContent, Root } from "mdast";
import { SKIP, visit } from "unist-util-visit";
import { getImageMetadata, isRelativePath } from "velite";

function isBlank(node: PhrasingContent): boolean {
  return node.type === "text" && node.value.trim() === "";
}

function assertUsable(image: Image) {
  if (!image.alt?.trim()) {
    throw new Error(`Image ${image.url} needs alt text`);
  }
  if (!isRelativePath(image.url)) {
    throw new Error(`Image ${image.url} must be stored next to the post`);
  }
}

async function addSize(image: Image, folder: string) {
  const file = await readFile(resolve(folder, image.url));
  const size = await getImageMetadata(file);
  if (!size) {
    throw new Error(`Image ${image.url} has no readable size`);
  }
  image.data = {
    ...image.data,
    hProperties: { width: size.width, height: size.height },
  };
}

function imagesOf(paragraph: Paragraph): Image[] {
  const images = paragraph.children.filter((node) => node.type === "image");
  const hasOtherContent = paragraph.children.some(
    (node) => node.type !== "image" && !isBlank(node),
  );
  if (images.length > 0 && hasOtherContent) {
    throw new Error(`Image ${images[0].url} needs its own paragraph`);
  }
  return images;
}

/**
 * Prepares Markdown images for ArticleImage: adds the file's width and height, so the page doesn't
 * jump while it loads, and lifts the image out of its paragraph, where a <figure> isn't valid HTML.
 * Must run before Velite rewrites the relative paths to public URLs.
 */
export function remarkPostImages() {
  return async (tree: Root, file: { path: string }) => {
    const images: Image[] = [];
    visit(tree, "image", (image) => {
      assertUsable(image);
      images.push(image);
    });
    visit(tree, "paragraph", (paragraph, index, parent) => {
      const paragraphImages = imagesOf(paragraph);
      if (!parent || index === undefined || paragraphImages.length === 0) {
        return;
      }
      // Images are inline in Markdown's types, but MDX renders them anywhere.
      parent.children.splice(index, 1, ...(paragraphImages as never[]));
      return [SKIP, index + paragraphImages.length];
    });
    await Promise.all(
      images.map((image) => addSize(image, dirname(file.path))),
    );
  };
}
