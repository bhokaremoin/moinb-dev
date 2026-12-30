/**
 * beautiful-mermaid silently skips what it can't read, which would publish a diagram with missing
 * arrows. These rules accept only lines it draws in full, so anything else fails the build.
 */

type LineRules = {
  /** Lines that stand on their own. */
  statements: RegExp[];
  opensGroup: RegExp;
  closesGroup: RegExp;
  /** Lines allowed only inside a group. */
  insideGroup: RegExp[];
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

const FLOWCHART: LineRules = {
  statements: [new RegExp(`^${NODE_GROUP}(?:${ARROW}${NODE_GROUP})*$`)],
  opensGroup: /^subgraph \S.*$/,
  closesGroup: /^end$/,
  insideGroup: [DIRECTION],
};

const SEQUENCE_DIAGRAM: LineRules = {
  statements: [
    /^(?:participant|actor) \w+(?: as \S.*)?$/,
    /^Note (?:(?:left|right) of \w+|over \w+(?:\s*,\s*\w+)?)\s*:\s*\S.*$/i,
    /^\w+\s*--?(?:>>|>|\)|x)\s*[+-]?\w+\s*:\s*\S.*$/,
  ],
  opensGroup: /^(?:loop|alt|opt|par|critical|break)(?: .*)?$/,
  closesGroup: /^end$/,
  insideGroup: [/^(?:else|and)(?: .*)?$/],
};

const STATE = String.raw`(?:\[\*\]|[\w\p{L}-]+)`;
const STATE_DIAGRAM: LineRules = {
  statements: [
    DIRECTION,
    new RegExp(`^${STATE}\\s*-->\\s*${STATE}(?:\\s*:\\s*\\S.*)?$`, "u"),
    /^state "[^"]+" as [\w\p{L}]+$/u,
    /^[\w\p{L}-]+\s*:\s*\S.*$/u,
  ],
  opensGroup: /^state (?:"[^"]+" as )?[\w\p{L}]+\s*\{$/u,
  closesGroup: /^\}$/,
  insideGroup: [],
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

function nodeIds(line: string): string[] {
  const withoutLabels = line
    .replaceAll(new RegExp(`(?<=\\w)(?:${NODE_SHAPE})`, "g"), " ")
    .replaceAll(new RegExp(ARROW, "g"), " ");
  return withoutLabels.match(new RegExp(NODE_ID, "g")) ?? [];
}

/** The renderer leaves a node where it first appears, so a later subgraph wouldn't contain it. */
function assertNodesBelong(
  line: string,
  openGroups: string[],
  firstGroups: Map<string, string>,
) {
  const currentGroup = openGroups.join("\n");
  for (const id of nodeIds(line)) {
    const firstGroup = firstGroups.get(id) ?? currentGroup;
    firstGroups.set(id, firstGroup);
    if (!firstGroup.startsWith(currentGroup)) {
      throw new Error(
        `"${line}": declare ${id} inside its subgraph before using it elsewhere`,
      );
    }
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

  const openGroups: string[] = [];
  const firstGroups = new Map<string, string>();
  const matches = (patterns: RegExp[], line: string) =>
    patterns.some((pattern) => pattern.test(line));

  for (const line of body) {
    const isInGroup = openGroups.length > 0;
    if (rules.opensGroup.test(line)) {
      openGroups.push(line);
    } else if (isInGroup && rules.closesGroup.test(line)) {
      openGroups.pop();
    } else if (isInGroup && matches(rules.insideGroup, line)) {
      continue;
    } else if (
      rules.closesGroup.test(line) ||
      !matches(rules.statements, line)
    ) {
      throw new Error(
        `"${line}" can't be read; check the arrow and put spaces around it`,
      );
    } else if (rules === FLOWCHART) {
      assertNodesBelong(line, openGroups, firstGroups);
    }
  }
  if (openGroups.length > 0) {
    throw new Error(`"${openGroups.at(-1)}" is never closed`);
  }
}
