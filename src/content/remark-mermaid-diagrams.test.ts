// @vitest-environment node
import type { Code, Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx-jsx";
import { describe, expect, it } from "vitest";

import { remarkMermaidDiagrams } from "./remark-mermaid-diagrams";

const FLOWCHART = "flowchart LR\n  A[Phone] --> B[Server]";

function transform(...blocks: Partial<Code>[]) {
  const tree: Root = {
    type: "root",
    children: blocks.map((block) => ({
      type: "code",
      lang: "mermaid",
      meta: 'title="A request"',
      value: FLOWCHART,
      ...block,
    })),
  };
  remarkMermaidDiagrams()(tree);
  return tree.children;
}

function attribute(node: unknown, name: string): string {
  const { attributes } = node as MdxJsxFlowElement;
  const match = attributes.find(
    (candidate) => "name" in candidate && candidate.name === name,
  );
  return String(match?.value);
}

describe("remarkMermaidDiagrams", () => {
  it("replaces a mermaid block with a titled drawing", () => {
    const [diagram] = transform({});

    expect(diagram).toMatchObject({ name: "MermaidDiagram" });
    expect(attribute(diagram, "title")).toBe("A request");
    expect(attribute(diagram, "svg")).toMatch(/^<svg[\s\S]*Phone[\s\S]*Server/);
  });

  it("leaves other code blocks alone", () => {
    const [block] = transform({ lang: "ts" });

    expect(block.type).toBe("code");
  });

  it("takes its colours and font from the site, not from the renderer", () => {
    const svg = attribute(transform({})[0], "svg");

    expect(svg).not.toContain("<style");
    expect(svg).not.toContain("googleapis");
    expect(svg).not.toMatch(/^<svg[^>]* style=/);
  });

  it("keeps ids unique, so two diagrams or a heading can't clash", () => {
    const [first, second] = transform({}, {}).map((node) =>
      attribute(node, "svg"),
    );
    const ids = (svg: string) =>
      [...svg.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);

    expect(ids(first).length).toBeGreaterThan(0);
    expect(ids(first).filter((id) => ids(second).includes(id))).toEqual([]);
    for (const [, reference] of first.matchAll(/url\(#([^)]+)\)/g)) {
      expect(ids(first)).toContain(reference);
    }
  });

  it("points both heads of a two-way arrow outwards", () => {
    const [diagram] = transform({ value: "flowchart LR\n  A <--> B" });

    // The start marker is already drawn backwards, so reversing it again would hide it in the box.
    expect(attribute(diagram, "svg")).toContain("marker-start");
    expect(attribute(diagram, "svg")).not.toContain("auto-start-reverse");
  });

  it("rejects a diagram without a title, which screen readers need", () => {
    expect(() => transform({ meta: null })).toThrow("needs a title");
  });

  it("rejects a diagram type it can't draw", () => {
    expect(() => transform({ value: "gantt\n  title Plan" })).toThrow(
      'Diagram "A request"',
    );
  });

  it("rejects a diagram that would be missing a line", () => {
    expect(() => transform({ value: "flowchart LR\n  A-->B" })).toThrow(
      'Diagram "A request" can\'t be drawn: "A-->B"',
    );
  });

  it("rejects a subgraph that would be drawn empty", () => {
    const emptySubgraph =
      "flowchart LR\n  A --> B\n  subgraph edge [Edge]\n  end";

    expect(() => transform({ value: emptySubgraph })).toThrow("empty subgraph");
  });

  it("rejects a diagram the renderer gives no position", () => {
    const arrowToItself =
      "flowchart LR\n  subgraph edge\n  A\n  end\n  B <--> B";

    expect(() => transform({ value: arrowToItself })).toThrow("no position");
  });

  it("accepts NaN as a label", () => {
    const [diagram] = transform({ value: "flowchart LR\n  A[NaN] --> B" });

    expect(attribute(diagram, "svg")).toContain("NaN");
  });
});
