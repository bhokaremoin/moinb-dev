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

type Point = { x: number; y: number };

/** Arrows with an end that touches neither side of its rectangular box, as "from-to". */
function looseArrows(source: string): string[] {
  const svg = renderMermaidSVG(source);
  const boxes = new Map(
    [
      ...svg.matchAll(
        /<g class="node" data-id="([^"]+)"[^>]*>\s*<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g,
      ),
    ].map(([, id, ...sides]) => [id, sides.map(Number)]),
  );
  const touches = ({ x, y }: Point, id: string) => {
    const [left, top, width, height] = boxes.get(id)!;
    return (
      x >= left - 1 &&
      x <= left + width + 1 &&
      y >= top - 1 &&
      y <= top + height + 1
    );
  };
  return [
    ...svg.matchAll(
      /class="edge" data-from="([^"]+)" data-to="([^"]+)"[^>]* points="([^"]+)"/g,
    ),
  ]
    .filter(([, from, to, points]) => {
      const path = points.split(" ").map((point) => {
        const [x, y] = point.split(",").map(Number);
        return { x, y };
      });
      return !touches(path[0], from) || !touches(path.at(-1)!, to);
    })
    .map(([, from, to]) => `${from}-${to}`);
}

function expectDrawn(source: string, texts: string[]) {
  const svg = renderMermaidSVG(source);
  for (const text of texts) {
    expect(svg).toContain(text);
  }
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

  it("flowchart: side-by-side subgraphs, with every arrow touching its boxes", () => {
    const source = lines(
      "%% a comment",
      "graph TD",
      "subgraph public [Public subnet]",
      "  direction LR",
      "  ALB[Load balancer]",
      "end",
      "subgraph private",
      "  ECS[Task] --> RDS[Database]",
      "end",
      "User --> ALB",
      "ALB --> ECS",
    );

    expect(() => assertDrawable(source)).not.toThrow();
    expect(arrowsDrawn(source)).toBe(3);
    expect(looseArrows(source)).toEqual([]);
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
      "U->>B: b",
      "end",
    );

    expect(() => assertDrawable(source)).not.toThrow();
    expectDrawn(source, [
      ...["Browser", "click: now", "done", "cached"],
      ...["[hit]", "[miss]", ">a<", ">b<"],
    ]);
  });

  it("state diagrams", () => {
    const source = lines(
      "stateDiagram-v2",
      "direction LR",
      "Idle : Waiting",
      'state "Very busy" as Very',
      "[*] --> Idle",
      "Idle-->Very : start",
      "Very --> [*]",
    );

    expect(() => assertDrawable(source)).not.toThrow();
    expect(arrowsDrawn(source)).toBe(3);
    expectDrawn(source, ["Waiting", "Very busy", "start"]);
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
  ])("%s: a group that is never closed", (...source) => {
    expect(() => assertDrawable(lines(...source))).toThrow("never closed");
  });

  it.each([
    "B->>A Yo",
    "activate A",
    "autonumber",
    "rect rgb(0,0,0)",
    "else no",
    "A-xB: lost",
  ])("sequence: %s", (badLine) => {
    expect(() =>
      assertDrawable(lines("sequenceDiagram", "A->>B: Hi", badLine)),
    ).toThrow(`"${badLine}"`);
  });

  it.each([
    "Idle -> Busy",
    "Idle:::hot --> Busy",
    "note right of Idle",
    "--",
    "}",
  ])("state: %s", (badLine) => {
    expect(() =>
      assertDrawable(lines("stateDiagram-v2", "[*] --> Idle", badLine)),
    ).toThrow(`"${badLine}"`);
  });

  it.each([
    ["flowchart LR", "A --> B", "A[Phone]"],
    ["flowchart LR", "A[Phone] --> B", "B{Cached?} --> C"],
    ["stateDiagram-v2", "[*] --> Idle", "Idle : Waiting"],
    ["stateDiagram-v2", "[*] --> Idle", 'state "Waiting" as Idle'],
    ["sequenceDiagram", "A->>B: hi", "participant B as Browser"],
    [
      ...["sequenceDiagram", "A->>B: hi", "Note right of C: idle"],
      "participant C as Cache",
    ],
  ])("%s: a label given after the first use (%s, %s)", (...source) => {
    expect(() => assertDrawable(lines(...source))).toThrow(
      `"${source.at(-1)}": label`,
    );
  });

  it("flowchart: reusing a labelled node by its name is fine", () => {
    const source = lines("flowchart LR", "A[Phone] --> B[Server]", "B --> A");

    expect(() => assertDrawable(source)).not.toThrow();
    expect(arrowsDrawn(source)).toBe(2);
  });

  it("flowchart: repeating the same label is fine", () => {
    const source = lines("flowchart LR", "A[Phone] --> B", "A[Phone] --> C");

    expect(() => assertDrawable(source)).not.toThrow();
    expect(arrowsDrawn(source)).toBe(2);
  });

  it("flowchart: a subgraph inside another, whose arrows can come loose", () => {
    expect(() =>
      assertDrawable(
        lines(
          "flowchart LR",
          "subgraph vpc",
          "subgraph public",
          "A",
          "end",
          "end",
        ),
      ),
    ).toThrow('"subgraph public": groups can\'t be nested');
  });

  it("flowchart: an arrow to a whole subgraph", () => {
    expect(() =>
      assertDrawable(
        lines(
          "flowchart LR",
          "subgraph edge [Edge]",
          "A --> B",
          "end",
          "C --> edge",
        ),
      ),
    ).toThrow("point the arrow at a node inside edge");
  });

  it("sequence: a block inside another, whose titles would overlap", () => {
    expect(() =>
      assertDrawable(
        lines(
          "sequenceDiagram",
          "A->>B: hi",
          "loop daily",
          "alt hit",
          "A->>B: a",
          "end",
          "end",
        ),
      ),
    ).toThrow("groups can't be nested");
  });

  it("state: a state that contains others, whose arrows can come loose", () => {
    expect(() =>
      assertDrawable(
        lines(
          "stateDiagram-v2",
          "[*] --> Idle",
          "state Recording {",
          "Listening --> Idle",
          "}",
        ),
      ),
    ).toThrow('"state Recording {"');
  });

  it("flowchart: groups whose names start the same are different groups", () => {
    expect(() =>
      assertDrawable(
        lines(
          "flowchart LR",
          ...["subgraph Edge cache", "A --> B", "end"],
          ...["subgraph Edge", "A --> C", "end"],
        ),
      ),
    ).toThrow("declare A inside its subgraph");
  });

  it("sequence: a note before the first message", () => {
    expect(() =>
      assertDrawable(
        lines("sequenceDiagram", "Note over A,B: first", "A->>B: hi"),
      ),
    ).toThrow("put the note after a message");
  });

  it.each(["parser->>A: tree", "android->>A: sync", "optimizer-->>A: x"])(
    "sequence: a sender the renderer mistakes for a keyword (%s)",
    (badLine) => {
      expect(() =>
        assertDrawable(lines("sequenceDiagram", "A->>B: hi", badLine)),
      ).toThrow("start the name with a capital letter");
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
