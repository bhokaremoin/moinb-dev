/**
 * beautiful-mermaid silently skips what it can't read, which would publish a diagram with missing
 * arrows. These rules accept only lines it draws in full, so anything else fails the build.
 */

type NameUse = { id: string; hasLabel: boolean };

type LineRules = {
  /** Lines that stand on their own. */
  statements: RegExp[];
  opensGroup: RegExp;
  closesGroup: RegExp;
  /** Lines allowed only inside a group. */
  insideGroup: RegExp[];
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
  opensGroup: /^subgraph \S.*$/,
  closesGroup: /^end$/,
  insideGroup: [DIRECTION],
  namesIn: (line) =>
    [...line.matchAll(ARROW_OR_NODE)].flatMap(({ groups }) =>
      groups?.id ? [{ id: groups.id, hasLabel: Boolean(groups.label) }] : [],
    ),
};

const NOTE =
  /^Note (?:(?:left|right) of |over )(\w+)(?:(?<=over \w+)\s*,\s*(\w+))?\s*:\s*\S.*$/i;
const PARTICIPANT = /^(?:participant|actor) (\w+)(?: as \S.*)?$/;
const MESSAGE = /^(\w+)\s*--?(?:>>|>|\))\s*[+-]?(\w+)\s*:\s*\S.*$/;

const SEQUENCE_DIAGRAM: LineRules = {
  statements: [PARTICIPANT, NOTE, MESSAGE],
  opensGroup: /^(?:loop|alt|opt|par|critical|break)(?: .*)?$/,
  closesGroup: /^end$/,
  insideGroup: [/^(?:else|and)(?: .*)?$/],
  namesIn: (line) => {
    const participant = PARTICIPANT.exec(line);
    if (participant) {
      return [{ id: participant[1], hasLabel: true }];
    }
    const [, first, second] = MESSAGE.exec(line) ?? NOTE.exec(line) ?? [];
    return [first, second]
      .filter(Boolean)
      .map((id) => ({ id, hasLabel: false }));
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
  opensGroup: /^state (?:"[^"]+" as )?[\w\p{L}]+\s*\{$/u,
  closesGroup: /^\}$/,
  insideGroup: [],
  namesIn: (line) => {
    const transition = TRANSITION.exec(line);
    if (transition) {
      return transition
        .slice(1, 3)
        .filter((id) => id !== "[*]")
        .map((id) => ({ id, hasLabel: false }));
    }
    const id = (STATE_ALIAS.exec(line) ?? STATE_DESCRIPTION.exec(line))?.[1];
    return id ? [{ id, hasLabel: true }] : [];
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
function assertLabelledFirst(names: NameUse[], seenIds: Set<string>) {
  for (const { id, hasLabel } of names) {
    if (hasLabel && seenIds.has(id)) {
      throw new Error(`label ${id} where it first appears`);
    }
    seenIds.add(id);
  }
}

/** The renderer leaves a node where it first appears, so a later subgraph wouldn't contain it. */
function assertNodesBelong(
  names: NameUse[],
  openGroups: number[],
  firstGroups: Map<string, number[]>,
) {
  for (const { id } of names) {
    const firstGroup = firstGroups.get(id) ?? [...openGroups];
    firstGroups.set(id, firstGroup);
    if (!openGroups.every((group, depth) => firstGroup[depth] === group)) {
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
  const openGroups: { line: string; number: number }[] = [];
  const seenIds = new Set<string>();
  const firstGroups = new Map<string, number[]>();
  let hasMessage = false;

  const checkLine = (line: string, lineNumber: number) => {
    const isInGroup = openGroups.length > 0;
    const matches = (patterns: RegExp[]) =>
      patterns.some((pattern) => pattern.test(line));

    if (rules === SEQUENCE_DIAGRAM) {
      assertSequenceOrder(line, hasMessage);
      hasMessage ||= MESSAGE.test(line);
    }
    if (rules.opensGroup.test(line)) {
      openGroups.push({ line, number: lineNumber });
      return;
    }
    if (isInGroup && rules.closesGroup.test(line)) {
      openGroups.pop();
      return;
    }
    if (isInGroup && matches(rules.insideGroup)) {
      return;
    }
    if (rules.closesGroup.test(line) || !matches(rules.statements)) {
      throw new Error("check the arrow and put spaces around it");
    }
    const names = rules.namesIn(line);
    assertLabelledFirst(names, seenIds);
    if (rules === FLOWCHART) {
      const groupNumbers = openGroups.map((group) => group.number);
      assertNodesBelong(names, groupNumbers, firstGroups);
    }
  };

  body.forEach((line, lineNumber) => {
    try {
      checkLine(line, lineNumber);
    } catch (cause) {
      throw new Error(`"${line}": ${(cause as Error).message}`, { cause });
    }
  });
  const unclosed = openGroups.at(-1);
  if (unclosed) {
    throw new Error(`"${unclosed.line}" is never closed`);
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
