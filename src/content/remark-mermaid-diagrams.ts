import { renderMermaidSVG } from "beautiful-mermaid";
import type { Code, Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx-jsx";
import { visit } from "unist-util-visit";

import { assertDrawable } from "./mermaid-syntax";

const EMPTY_SUBGRAPH = /<g class="subgraph"[^>]*>\s*<rect [^>]*width="0"/;
const BROKEN_POSITION =
  / (?:x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|points|d|viewBox|transform)="[^"]*(?:NaN|Infinity)/;

function titleOf(block: Code): string {
  const title = /title="([^"]+)"/.exec(block.meta ?? "")?.[1];
  if (!title) {
    throw new Error('A mermaid block needs a title: ```mermaid title="..."');
  }
  return title;
}

/**
 * The renderer brings its own colours and a Google Fonts import, in a <style> that would apply to
 * the whole page. Without them the drawing uses the `.mermaid-diagram` colours in globals.css.
 */
function removeRendererStyles(svg: string): string {
  return svg
    .replace(/<style>[\s\S]*?<\/style>/, "")
    .replace(/^(<svg[^>]*?) style="[^"]*"/, "$1");
}

/** The start marker is already drawn backwards; reversing it again hides it inside the box. */
function fixStartArrows(svg: string): string {
  return svg.replaceAll('orient="auto-start-reverse"', 'orient="auto"');
}

function prefixIds(svg: string, prefix: string): string {
  return svg
    .replaceAll(/ id="([^"]+)"/g, ` id="${prefix}$1"`)
    .replaceAll(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`);
}

function messageOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

function drawDiagram(source: string, title: string, position: number): string {
  let svg: string;
  try {
    assertDrawable(source);
    svg = renderMermaidSVG(source, { transparent: true });
  } catch (cause) {
    throw new Error(`Diagram "${title}" can't be drawn: ${messageOf(cause)}`, {
      cause,
    });
  }
  if (EMPTY_SUBGRAPH.test(svg)) {
    throw new Error(`Diagram "${title}" has an empty subgraph`);
  }
  if (BROKEN_POSITION.test(svg)) {
    throw new Error(
      `Diagram "${title}" has parts with no position; remove arrows from a box to itself, or try another direction`,
    );
  }
  return prefixIds(
    fixStartArrows(removeRendererStyles(svg)),
    `diagram-${position}-`,
  );
}

function diagramElement(title: string, svg: string): MdxJsxFlowElement {
  return {
    type: "mdxJsxFlowElement",
    name: "MermaidDiagram",
    attributes: [
      { type: "mdxJsxAttribute", name: "title", value: title },
      { type: "mdxJsxAttribute", name: "svg", value: svg },
    ],
    children: [],
  };
}

/** Draws ```mermaid blocks while the content is built, so visitors download no diagram library. */
export function remarkMermaidDiagrams() {
  return (tree: Root) => {
    let diagramCount = 0;
    visit(tree, "code", (block, index, parent) => {
      if (block.lang !== "mermaid" || !parent || index === undefined) {
        return;
      }
      diagramCount += 1;
      const title = titleOf(block);
      const svg = drawDiagram(block.value, title, diagramCount);
      parent.children[index] = diagramElement(title, svg);
    });
  };
}
