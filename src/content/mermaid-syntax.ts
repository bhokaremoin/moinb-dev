/**
 * beautiful-mermaid silently skips what it can't read, which would publish a diagram with missing
 * arrows. These rules accept only lines it draws in full, so anything else fails the build. Groups
 * are its weak spot, so a group inside another is left out on purpose for every type.
 */

type OpenGroup = { openingLine: string };

type NameUse = { id: string; label?: string };

type LineRules = {
  /** Lines that stand on their own. */
  statements: RegExp[];
  groups?: {
    opens: RegExp;
    closes: RegExp;
    /** Lines allowed only inside a group. */
    inside: RegExp[];
  };
  /** The nodes, participants or states a line names, in order. */
  namesIn: (line: string) => NameUse[];
};

const DIRECTION = /^direction (?:TD|TB|LR|BT|RL)$/;

const NODE_ID = String.raw`\w+(?:-\w+)*`;
const NODE_SHAPE = [
  String.raw`\(\(\([^()]+\)\)\)`,
  String.raw`\(\([^()]+\)\)`,
  String.raw`\(\[[^\[\]]+\]\)`,
  String.raw`\([^()]+\)`,
  String.raw`\[\[[^\[\]]+\]\]`,
  String.raw`\[[^\[\]]+\]`,
  String.raw`\{\{[^{}]+\}\}`,
  String.raw`\{[^{}]+\}`,
].join("|");
const NODE = `${NODE_ID}(?:${NODE_SHAPE})?`;
const NODE_GROUP = `${NODE}(?:\\s+&\\s+${NODE})*`;
const PLAIN_ARROW = String.raw`<?(?:-->|-\.->|==>|---|-\.-|===)(?:\|[^|]+\|)?`;
const LABELLED_ARROW = String.raw`<?(?:--|-\.|==)\s+[^\s<>|-][^<>|]*\s+(?:-->|---|\.->|-\.-|==>|===)`;
// Without a space or a closing bracket before the arrow, its dashes are read as part of the name.
const ARROW = `\\s*(?<=[\\s\\])}])(?:${PLAIN_ARROW}|${LABELLED_ARROW})\\s*`;

const ARROW_OR_NODE = new RegExp(
  `${ARROW}|(?<id>${NODE_ID})(?<label>${NODE_SHAPE})?`,
  "g",
);

const FLOWCHART: LineRules = {
  statements: [new RegExp(`^${NODE_GROUP}(?:${ARROW}${NODE_GROUP})*$`)],
  groups: { opens: /^subgraph \S.*$/, closes: /^end$/, inside: [DIRECTION] },
  namesIn: (line) =>
    [...line.matchAll(ARROW_OR_NODE)].flatMap(({ groups }) =>
      groups?.id ? [{ id: groups.id, label: groups.label }] : [],
    ),
};

const NOTE =
  /^Note (?:(?:left|right) of |over )(\w+)(?:(?<=over \w+)\s*,\s*(\w+))?\s*:\s*\S.*$/i;
const PARTICIPANT = /^(?:participant|actor) (\w+)(?: as \S.*)?$/;
const MESSAGE = /^(\w+)\s*--?(?:>>|>|\))\s*[+-]?(\w+)\s*:\s*\S.*$/;

const SEQUENCE_DIAGRAM: LineRules = {
  statements: [PARTICIPANT, NOTE, MESSAGE],
  groups: {
    opens: /^(?:loop|alt|opt|par|critical|break)(?: .*)?$/,
    closes: /^end$/,
    inside: [/^(?:else|and)(?: .*)?$/],
  },
  namesIn: (line) => {
    const participant = PARTICIPANT.exec(line);
    if (participant) {
      return [{ id: participant[1], label: line }];
    }
    const [, first, second] = MESSAGE.exec(line) ?? NOTE.exec(line) ?? [];
    return [first, second].filter(Boolean).map((id) => ({ id }));
  },
};
// The renderer looks for these at the start of a line without checking where the word ends.
const KEYWORD_SENDER =
  /^(?:loop|alt|opt|par|critical|break|rect|else|and)\w*\s*-/;

const STATE_ID = String.raw`[\w\p{L}-]+`;
const STATE = String.raw`(?:\[\*\]|${STATE_ID})`;
const TRANSITION = new RegExp(
  `^(${STATE})\\s*-->\\s*(${STATE})(?:\\s*:\\s*\\S.*)?$`,
  "u",
);
const STATE_ALIAS = /^state "[^"]+" as ([\w\p{L}]+)$/u;
const STATE_DESCRIPTION = new RegExp(`^(${STATE_ID})\\s*:\\s*[^\\s:].*$`, "u");

const STATE_DIAGRAM: LineRules = {
  statements: [DIRECTION, TRANSITION, STATE_ALIAS, STATE_DESCRIPTION],
  namesIn: (line) => {
    const transition = TRANSITION.exec(line);
    if (transition) {
      return transition
        .slice(1, 3)
        .filter((id) => id !== "[*]")
        .map((id) => ({ id }));
    }
    const id = (STATE_ALIAS.exec(line) ?? STATE_DESCRIPTION.exec(line))?.[1];
    return id ? [{ id, label: line }] : [];
  },
};

const RULES_BY_HEADER: [header: RegExp, rules: LineRules][] = [
  [/^(?:graph|flowchart) (?:TD|TB|LR|BT|RL)$/, FLOWCHART],
  [/^sequenceDiagram$/, SEQUENCE_DIAGRAM],
  [/^stateDiagram(?:-v2)?$/, STATE_DIAGRAM],
];

function rulesFor(header: string): LineRules {
  const match = RULES_BY_HEADER.find(([pattern]) => pattern.test(header));
  if (!match) {
    throw new Error(
      `"${header}" isn't supported; start with flowchart, sequenceDiagram or stateDiagram-v2 (a flowchart also needs a direction, such as TD)`,
    );
  }
  return match[1];
}

/** The renderer uses only what the first mention of a name says about it. */
function assertLabelledFirst(
  names: NameUse[],
  labels: Map<string, string | undefined>,
) {
  for (const { id, label } of names) {
    if (!labels.has(id)) {
      labels.set(id, label);
    } else if (label && labels.get(id) !== label) {
      throw new Error(`label ${id} where it first appears, and only once`);
    }
  }
}

function subgraphId(openingLine: string): string {
  const name = openingLine.replace(/^subgraph /, "").trim();
  const idBeforeLabel = /^([\w-]+)\s*\[.+\]$/.exec(name)?.[1];
  return idBeforeLabel ?? name.replace(/\s+/g, "_").replace(/\W/g, "");
}

/** Arrows to a whole subgraph can come loose or add an empty box. */
function assertNotSubgraphs(names: NameUse[], body: string[]) {
  const subgraphIds = body
    .filter((line) => FLOWCHART.groups?.opens.test(line))
    .map(subgraphId);
  const subgraph = names.find(({ id }) => subgraphIds.includes(id));
  if (subgraph) {
    throw new Error(
      `${subgraph.id} is a subgraph; point the arrow at a node inside ${subgraph.id}`,
    );
  }
}

/** The renderer leaves a node where it first appears, so a later subgraph wouldn't contain it. */
function assertNodesBelong(
  names: NameUse[],
  openGroup: OpenGroup | undefined,
  firstGroups: Map<string, OpenGroup | undefined>,
) {
  for (const { id } of names) {
    if (!firstGroups.has(id)) {
      firstGroups.set(id, openGroup);
    }
    if (openGroup && firstGroups.get(id) !== openGroup) {
      throw new Error(
        `declare ${id} inside its subgraph before using it elsewhere`,
      );
    }
  }
}

function assertSequenceOrder(line: string, hasMessage: boolean) {
  if (KEYWORD_SENDER.test(line)) {
    throw new Error(
      "this name reads as a keyword; start the name with a capital letter",
    );
  }
  if (NOTE.test(line) && !hasMessage) {
    throw new Error("put the note after a message");
  }
}

function assertLinesDrawable(rules: LineRules, body: string[]) {
  let openGroup: OpenGroup | undefined;
  let hasMessage = false;
  const labels = new Map<string, string | undefined>();
  const firstGroups = new Map<string, OpenGroup | undefined>();

  const checkLine = (line: string) => {
    const matches = (patterns: RegExp[] = []) =>
      patterns.some((pattern) => pattern.test(line));

    if (rules === SEQUENCE_DIAGRAM) {
      assertSequenceOrder(line, hasMessage);
      hasMessage ||= MESSAGE.test(line);
    }
    if (rules.groups?.opens.test(line)) {
      if (openGroup) {
        throw new Error("groups can't be nested; put them side by side");
      }
      openGroup = { openingLine: line };
      return;
    }
    if (openGroup && rules.groups?.closes.test(line)) {
      openGroup = undefined;
      return;
    }
    if (openGroup && matches(rules.groups?.inside)) {
      return;
    }
    if (rules.groups?.closes.test(line) || !matches(rules.statements)) {
      throw new Error(
        "this line isn't supported; if it has an arrow, check it and put spaces around it",
      );
    }
    const names = rules.namesIn(line);
    assertLabelledFirst(names, labels);
    if (rules === FLOWCHART) {
      assertNotSubgraphs(names, body);
      assertNodesBelong(names, openGroup, firstGroups);
    }
  };

  for (const line of body) {
    try {
      checkLine(line);
    } catch (cause) {
      throw new Error(`"${line}": ${(cause as Error).message}`, { cause });
    }
  }
  if (openGroup) {
    throw new Error(
      `"${(openGroup as OpenGroup).openingLine}" is never closed`,
    );
  }
}

export function assertDrawable(source: string) {
  const [header = "", ...body] = source
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("%%"));
  const rules = rulesFor(header);
  if (body.length === 0) {
    throw new Error("it is empty");
  }
  assertLinesDrawable(rules, body);
}
