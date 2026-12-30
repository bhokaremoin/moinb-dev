import {
  Group,
  MathUtils,
  Mesh,
  type MeshStandardMaterial,
  TorusGeometry,
  Vector3,
} from "three";

import { createArm } from "./arm";
import { armourPanel, type PanelRow } from "./armour-panel";
import {
  ball,
  cylinder,
  glowing,
  limb,
  metal,
  roundedBox,
  stretchBetween,
} from "../scene-kit/mesh-builders";
import { mergeMeshes } from "../scene-kit/merge-meshes";
import type { WorkRoutine } from "./performance-timeline";

const BLINK_EVERY_SECONDS = 4.3;
const BLINK_SECONDS = 0.13;
const HEAD_HEIGHT = 0.47;

const COLORS = {
  armour: "#39415a",
  joints: "#1d212c",
  plate: "#aeb8d0",
  accent: "#3f5be0",
  trim: "#d9a24a",
  glow: "#4cc4ff",
};

// The upper body is modelled around its own origin and stands this far off the ground.
const LEG_LIFT = 0.27;
const LEFT = 1;
const RIGHT = -1;
const HANDS = {
  typing: new Vector3(0.17, 1.0, 0.62),
  resting: new Vector3(0.56, 0.74, 0.12),
  waving: new Vector3(0.88, 1.68, 0.2),
  atScreens: new Vector3(0.12, 1.28, 0.68),
  sweptAside: new Vector3(0.78, 1.5, 0.45),
  aroundHologram: new Vector3(0.28, 1.06, 0.6),
};

export type CharacterPose = {
  waving: number;
  /** 1 while working at the desk, 0 with the arms at rest. */
  working: number;
  /** Where the head is turned while looking around, from -1 to 1. */
  lookingAround: number;
  routine: WorkRoutine;
};

export type Character = {
  group: Group;
  pose: (seconds: number, pose: CharacterPose) => void;
};

type ArmourMaterials = Record<
  "armour" | "joints" | "plate" | "accent" | "trim" | "light",
  MeshStandardMaterial
>;

function faceDepth(x: number, y: number): number {
  return 0.45 - x * x * 0.95 - (y - 0.02) ** 2 * 0.55;
}

function mirrored(rows: PanelRow[]): PanelRow[] {
  return rows.map(([y, left, right]) => [y, -right, -left]);
}

function createHelmet({
  armour,
  joints,
  plate,
  accent,
  trim,
}: ArmourMaterials) {
  const group = new Group();
  const eyeGlow = glowing(COLORS.glow, 1);
  const raised = (height: number) => (x: number, y: number) =>
    faceDepth(x, y) + height;

  const faceplate = armourPanel(
    [
      [0.31, -0.13, 0.13],
      [0.2, -0.29, 0.29],
      [0.02, -0.32, 0.32],
      [-0.16, -0.28, 0.28],
      [-0.35, -0.14, 0.14],
    ],
    faceDepth,
    0.13,
    plate,
  );
  const foreheadStripe = armourPanel(
    [
      [0.3, -0.09, 0.09],
      [0.15, -0.025, 0.025],
    ],
    raised(0.008),
    0.01,
    accent,
  );
  const mouth = armourPanel(
    [
      [-0.2, -0.085, 0.085],
      [-0.222, -0.065, 0.065],
    ],
    raised(0.004),
    0.005,
    joints,
  );
  group.add(
    roundedBox([0.8, 0.8, 0.76], 0.3, armour, [0, 0.02, 0]),
    roundedBox([0.4, 0.2, 0.34], 0.09, armour, [0, -0.33, 0.17]),
    roundedBox([0.1, 0.4, 0.05], 0.024, accent, [0, 0.06, -0.362]),
    roundedBox([0.1, 0.05, 0.56], 0.024, accent, [0, 0.415, -0.04]),
    roundedBox([0.42, 0.05, 0.05], 0.02, plate, [0, -0.2, -0.36]),
    roundedBox([0.34, 0.04, 0.05], 0.018, joints, [0, -0.27, -0.345]),
    armourPanel(
      [
        [-0.27, -0.05, 0.05],
        [-0.335, -0.035, 0.035],
      ],
      raised(0.012),
      0.012,
      trim,
    ),
    faceplate,
    foreheadStripe,
    mouth,
  );

  const socketRows: PanelRow[] = [
    [0.095, 0.075, 0.225],
    [0.03, 0.05, 0.262],
    [-0.045, 0.085, 0.225],
  ];
  const eyeRows: PanelRow[] = [
    [0.036, -0.055, 0.06],
    [0, -0.075, 0.085],
    [-0.036, -0.05, 0.055],
  ];
  const cheekLineRows: PanelRow[] = [
    [-0.06, 0.2, 0.21],
    [-0.17, 0.165, 0.175],
    [-0.32, 0.1, 0.11],
  ];
  const eyes = [-1, 1].map((side) => {
    const facing = (rows: PanelRow[]) => (side > 0 ? rows : mirrored(rows));
    // The eye is built around its own middle so that blinking closes it in place.
    const eye = armourPanel(
      facing(eyeRows),
      (x, y) => faceDepth(x + side * 0.155, y + 0.027) + 0.012,
      0.006,
      eyeGlow,
    );
    eye.position.set(side * 0.155, 0.027, 0);

    const earpiece = cylinder(0.13, 0.08, plate, [side * 0.41, 0, 0]);
    const earLight = cylinder(0.06, 0.09, eyeGlow, [side * 0.415, 0, 0]);
    const earRim = cylinder(0.142, 0.04, trim, [side * 0.405, 0, 0]);
    earRim.rotation.z = Math.PI / 2;
    const fin = roundedBox([0.035, 0.26, 0.09], 0.015, plate, [
      side * 0.42,
      0.2,
      -0.07,
    ]);
    fin.rotation.x = -0.35;
    earpiece.rotation.z = Math.PI / 2;
    earLight.rotation.z = Math.PI / 2;
    group.add(
      armourPanel(facing(socketRows), raised(0.006), 0.008, joints),
      armourPanel(facing(cheekLineRows), raised(0.003), 0, joints),
      eye,
      earpiece,
      earRim,
      fin,
      earLight,
    );
    return eye;
  });
  mergeMeshes(group, eyes);
  return { group, eyes };
}

function createChestLight(plate: MeshStandardMaterial) {
  const group = new Group();
  const light = glowing(COLORS.glow, 1);
  const core = cylinder(0.075, 0.03, light, [0, 0, 0]);
  core.rotation.x = Math.PI / 2;
  const rim = new Mesh(new TorusGeometry(0.098, 0.02, 12, 40), plate);
  group.add(core, rim);
  group.position.set(0, 1.2, 0.285);
  return { group, light };
}

function createTorso({
  armour,
  joints,
  plate,
  accent,
  trim,
  light,
}: ArmourMaterials) {
  const group = new Group();
  const chestPlate = armourPanel(
    [
      [1.36, -0.27, 0.27],
      [1.22, -0.35, 0.35],
      [0.98, -0.2, 0.2],
    ],
    (x) => 0.275 - x * x * 0.45,
    0.06,
    accent,
  );

  group.add(
    cylinder(0.13, 0.24, joints, [0, 1.42, 0]),
    roundedBox([0.76, 0.5, 0.48], 0.15, armour, [0, 1.14, 0]),
    roundedBox([0.46, 0.34, 0.36], 0.12, joints, [0, 0.82, 0]),
    roundedBox([0.54, 0.16, 0.42], 0.07, armour, [0, 0.68, 0.02]),
    chestPlate,
    roundedBox([0.44, 0.34, 0.06], 0.028, accent, [0, 1.16, -0.235]),
    cylinder(0.2, 0.05, plate, [0, 1.385, 0]),
    cylinder(0.165, 0.03, trim, [0, 1.42, 0]),
    roundedBox([0.17, 0.09, 0.05], 0.02, trim, [0, 0.68, 0.225]),
  );
  for (const [y, width] of [
    [0.91, 0.3],
    [0.83, 0.27],
    [0.75, 0.24],
  ]) {
    group.add(roundedBox([width, 0.062, 0.06], 0.02, plate, [0, y, 0.175]));
  }
  for (const y of [1.28, 1.2, 1.12, 1.04, 0.92, 0.82]) {
    group.add(roundedBox([0.09, 0.055, 0.05], 0.018, plate, [0, y, -0.265]));
  }

  for (const side of [-1, 1]) {
    const pauldron = new Group();
    pauldron.position.set(side * 0.43, 1.31, 0);
    pauldron.rotation.z = side * -0.3;
    pauldron.add(
      ball([0.185, 0.15, 0.2], armour, [0, 0, 0]),
      ball([0.15, 0.14, 0.165], plate, [0, 0.035, 0]),
      roundedBox([0.07, 0.03, 0.3], 0.014, accent, [0, 0.165, 0]),
    );

    const thruster = cylinder(0.075, 0.05, plate, [side * 0.135, 1.2, -0.275]);
    const thrusterLight = cylinder(0.05, 0.056, light, [
      side * 0.135,
      1.2,
      -0.277,
    ]);
    thruster.rotation.x = Math.PI / 2;
    thrusterLight.rotation.x = Math.PI / 2;

    const hipJoint = cylinder(0.085, 0.05, plate, [side * 0.275, 0.68, 0.02]);
    hipJoint.rotation.z = Math.PI / 2;
    group.add(
      pauldron,
      thruster,
      thrusterLight,
      hipJoint,
      roundedBox([0.03, 0.12, 0.2], 0.012, trim, [side * 0.375, 1.02, 0]),
      roundedBox([0.03, 0.025, 0.15], 0.01, light, [side * 0.385, 1.04, 0]),
    );
  }
  return group;
}

function createLegs({
  armour,
  joints,
  plate,
  accent,
  trim,
  light,
}: ArmourMaterials) {
  const group = new Group();
  for (const side of [-1, 1]) {
    const hip = new Vector3(side * 0.17, 0.9, 0);
    const knee = new Vector3(side * 0.2, 0.52, 0.03);
    const ankle = new Vector3(side * 0.21, 0.16, 0);
    const thigh = limb(0.3, 0.13, joints);
    const shin = limb(0.28, 0.125, armour);
    // Upwards, because a limb turned upside down can end up with its front plates at the side.
    stretchBetween(thigh, knee, hip);
    stretchBetween(shin, ankle, knee);
    thigh.add(
      cylinder(0.148, 0.2, armour, [0, 0.03, 0]),
      cylinder(0.152, 0.02, trim, [0, -0.08, 0]),
    );
    shin.add(
      roundedBox([0.15, 0.22, 0.05], 0.02, accent, [0, -0.02, 0.105]),
      roundedBox([0.022, 0.14, 0.02], 0.008, light, [0, -0.02, 0.128]),
      roundedBox([0.13, 0.2, 0.06], 0.025, plate, [0, 0.03, -0.11]),
      cylinder(0.14, 0.03, plate, [0, -0.15, 0]),
    );
    group.add(
      thigh,
      shin,
      ball([0.12, 0.12, 0.1], plate, [side * 0.2, 0.52, 0.09]),
      roundedBox([0.23, 0.16, 0.38], 0.06, armour, [side * 0.21, 0.08, 0.07]),
      roundedBox([0.17, 0.05, 0.14], 0.02, accent, [side * 0.21, 0.16, 0.14]),
    );
  }
  return group;
}

export function createCharacter(): Character {
  const group = new Group();
  const materials: ArmourMaterials = {
    armour: metal(COLORS.armour),
    joints: metal(COLORS.joints, 0.55),
    plate: metal(COLORS.plate, 0.3),
    accent: metal(COLORS.accent),
    trim: metal(COLORS.trim, 0.3),
    light: glowing(COLORS.glow, 1),
  };
  const helmet = createHelmet(materials);
  const chestLight = createChestLight(materials.plate);
  const neck = new Group();
  helmet.group.position.y = HEAD_HEIGHT;
  neck.add(helmet.group);

  const armMaterials = {
    armour: materials.armour,
    joints: materials.joints,
    hand: materials.plate,
    accent: materials.accent,
    trim: materials.trim,
    palmLight: chestLight.light,
  };
  const leftArm = createArm(
    new Vector3(0.4, 1.26, 0.02),
    new Vector3(1, -0.8, -0.3),
    armMaterials,
  );
  const rightArm = createArm(
    new Vector3(-0.4, 1.26, 0.02),
    new Vector3(-1, -0.8, -0.3),
    armMaterials,
  );
  const upperBody = new Group();
  upperBody.position.y = LEG_LIFT;
  upperBody.add(
    mergeMeshes(createTorso(materials)),
    chestLight.group,
    neck,
    leftArm.group,
    rightArm.group,
  );
  group.add(mergeMeshes(createLegs(materials)), upperBody);

  function handAt(
    side: number,
    seconds: number,
    working: number,
    { reaching, sweep, shaping, stretch }: WorkRoutine,
  ): Vector3 {
    const keyPress =
      Math.max(Math.sin(seconds * 15 + (side * Math.PI) / 2), 0) * 0.045;
    const workingHand = HANDS.typing.clone();
    workingHand.y += keyPress;
    if (side === RIGHT) {
      const flickingHand = HANDS.atScreens
        .clone()
        .lerp(HANDS.sweptAside, sweep);
      workingHand.lerp(flickingHand, reaching);
    }
    // The hands circle in opposite directions, which reads as turning the hologram.
    const turning = seconds * 2.4 + (side * Math.PI) / 2;
    const shapingHand = HANDS.aroundHologram.clone();
    shapingHand.x += stretch * 0.24;
    shapingHand.y += Math.sin(turning) * 0.09;
    shapingHand.z += Math.cos(turning) * 0.05;
    workingHand.lerp(shapingHand, shaping);

    const hand = HANDS.resting.clone().lerp(workingHand, working);
    hand.x *= side;
    return hand;
  }

  function pose(
    seconds: number,
    { waving, working, lookingAround, routine }: CharacterPose,
  ) {
    const readingScreens =
      Math.sin(seconds * 0.6) * 0.22 * working * (1 - routine.shaping);
    const followingSweep = routine.reaching * routine.sweep * -0.5 * working;
    const typingNod =
      (MathUtils.lerp(0.08, 0.16, routine.shaping) +
        Math.sin(seconds * 2.4) * 0.02) *
      working;

    neck.position.y = 1.44 + Math.sin(seconds * 1.8) * 0.008;
    neck.rotation.set(
      typingNod,
      readingScreens + followingSweep + lookingAround * 0.6,
      Math.sin(seconds * 3) * 0.06 * waving,
    );

    const isBlinking =
      seconds % BLINK_EVERY_SECONDS > BLINK_EVERY_SECONDS - BLINK_SECONDS;
    for (const eye of helmet.eyes) {
      eye.scale.y = isBlinking ? 0.15 : 1 + waving * 0.2;
    }
    chestLight.light.emissiveIntensity = 1.05 + Math.sin(seconds * 2.6) * 0.3;

    const waveSwing = Math.sin(seconds * 9) * 0.1;
    const wavingHand = HANDS.waving
      .clone()
      .add(new Vector3(waveSwing, -Math.abs(waveSwing) * 0.3, 0));

    leftArm.reachFor(
      handAt(LEFT, seconds, working, routine).lerp(wavingHand, waving),
    );
    rightArm.reachFor(handAt(RIGHT, seconds, working, routine));
  }

  return { group, pose };
}
