// @vitest-environment node
import { renderMermaidSVG } from "beautiful-mermaid";
import { describe, expect, it } from "vitest";

import { assertDrawable } from "./mermaid-syntax";

function lines(...source: string[]): string {
  return source.join("\n");
}

function arrowsDrawn(source: string): number {
  return [...renderMermaidSVG(source).matchAll(/class="edge"/g)].length;
}

describe("assertDrawable accepts what the renderer draws in full", () => {
  it.each([
    ["spaced arrows", 1, "A --> B"],
    ["arrows right after a shape", 1, "A[Start]-->B[End]"],
    ["chains", 2, "A[One] --> B(Two) -.-> C{Three}"],
    ["parallel links", 4, "A & B --> C & D"],
    ["arrow labels", 1, "A[Phone] -->|voice, or text| B[Server]"],
    ["labels inside the arrow", 1, "A -- yes --> B"],
    ["lines, thick and two-way arrows", 3, "A --- B ==> C <--> D"],
    [
      "every shape",
      5,
      "A((a)) --> B([b]) --> C[(c)] --> D{{d}} --> E[[e]] --> F(((f)))",
    ],
    [
      "quotes, brackets and dashes in labels",
      1,
      'us-east["API (v2) -- main"] --> B',
    ],
  ])("flowchart: %s", (_, arrowCount, line) => {
    const source = lines("flowchart LR", line);

    expect(() => assertDrawable(source)).not.toThrow();
    expect(arrowsDrawn(source)).toBe(arrowCount);
  });

  it("flowchart: comments, nested subgraphs and links between them", () => {
    const source = lines(
      "%% a comment",
      "graph TD",
      "subgraph outer [Outer]",
      "  direction LR",
      "  subgraph inner",
      "    B[Bee]",
      "  end",
      "  B --> C",
      "end",
      "A --> B",
    );

    expect(() => assertDrawable(source)).not.toThrow();
    expect(arrowsDrawn(source)).toBe(2);
  });

  it("sequence diagrams", () => {
    const source = lines(
      "sequenceDiagram",
      "participant B as Browser",
      "actor U",
      "U->>+B: click: now",
      "B-->>-U: done",
      "Note over U,B: cached",
      "alt hit",
      "U-)B: a",
      "else miss",
      "U-xB: b",
      "end",
    );

    expect(() => assertDrawable(source)).not.toThrow();
    const svg = renderMermaidSVG(source);
    for (const text of ["Browser", "click: now", "done", "cached"]) {
      expect(svg).toContain(text);
    }
  });

  it("state diagrams", () => {
    const source = lines(
      "stateDiagram-v2",
      "direction LR",
      "[*] --> Idle",
      "Idle-->Busy : start",
      'state "Very busy" as Very',
      "Idle : Waiting",
      "state Group {",
      "  One --> Two",
      "}",
      "Busy --> [*]",
    );

    expect(() => assertDrawable(source)).not.toThrow();
    expect(arrowsDrawn(source)).toBe(4);
  });
});

describe("assertDrawable names the line the renderer would skip or misread", () => {
  it.each([
    ["no spaces around the arrow", "A-->B"],
    ["an arrow it doesn't know", "A[Phone] --x B[Server]"],
    ["a label without spaces", "A --text--> B"],
    ["a one-dash arrow", "B -> C[Db]"],
    ["a missing target", "A -->"],
    ["an unclosed label", "A --> B[Server"],
    ["its own colours", "style A fill:#f00"],
    ["end without a subgraph", "end"],
  ])("flowchart: %s", (_, badLine) => {
    expect(() =>
      assertDrawable(
        lines("flowchart LR", "X[Fine] --> Y[Also fine]", badLine),
      ),
    ).toThrow(`"${badLine}"`);
  });

  it("flowchart: a node used before the subgraph it belongs to", () => {
    expect(() =>
      assertDrawable(
        lines("flowchart LR", "A --> B", "subgraph edge", "B --> C", "end"),
      ),
    ).toThrow("declare B inside its subgraph before using it");
  });

  it.each([
    ["flowchart LR", "subgraph edge", "A"],
    ["sequenceDiagram", "loop daily", "A->>B: Hi"],
    ["stateDiagram-v2", "state Group {", "A --> B"],
  ])("%s: a group that is never closed", (...source) => {
    expect(() => assertDrawable(lines(...source))).toThrow("never closed");
  });

  it.each([
    "B->>A Yo",
    "activate A",
    "autonumber",
    "rect rgb(0,0,0)",
    "else no",
  ])("sequence: %s", (badLine) => {
    expect(() =>
      assertDrawable(lines("sequenceDiagram", "A->>B: Hi", badLine)),
    ).toThrow(`"${badLine}"`);
  });

  it.each(["Idle -> Busy", "note right of Idle", "--", "}"])(
    "state: %s",
    (badLine) => {
      expect(() =>
        assertDrawable(lines("stateDiagram-v2", "[*] --> Idle", badLine)),
      ).toThrow(`"${badLine}"`);
    },
  );

  it("a diagram with nothing in it", () => {
    expect(() => assertDrawable("flowchart LR\n  %% later")).toThrow("empty");
  });

  it("a type that isn't supported", () => {
    expect(() => assertDrawable('pie\n  "a": 3')).toThrow(
      "flowchart, sequenceDiagram or stateDiagram-v2",
    );
  });
});
