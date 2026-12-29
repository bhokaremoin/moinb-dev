import { Color, Group, MathUtils, Mesh, TorusGeometry, Vector3 } from "three";

import { createArm } from "./arm";
import { beardDensity, createHair } from "./head-covering";
import { createFace, facePoint } from "./head-shape";
import {
  ball,
  cylinder,
  limb,
  matte,
  roundedBox,
  stretchBetween,
} from "./mesh-builders";

const BLINK_EVERY_SECONDS = 3.7;
const BLINK_SECONDS = 0.14;
const EYE_SCALE = 1.12;

const COLORS = {
  skin: "#d69e80",
  lips: "#b57767",
  lipLine: "#7d4a40",
  hair: "#17130f",
  beard: "#3d2c23",
  eyes: "#2b1a12",
  eyeWhites: "#f4efe8",
  hoodie: "#2b303c",
  hoodieTrim: "#6b7283",
  jeans: "#a9bdd8",
  shoes: "#dccfb8",
  soles: "#6a675f",
  watchStrap: "#101216",
  watchFace: "#c9cfdd",
};

const TYPING_HAND = {
  left: new Vector3(0.15, 1.0, 0.68),
  right: new Vector3(-0.15, 1.0, 0.68),
};
const WAVING_HAND = new Vector3(0.86, 1.68, 0.3);

export type Character = {
  group: Group;
  /** `greeting` blends from typing (0) to waving at the visitor (1). */
  pose: (seconds: number, greeting: number) => void;
};

function createEye(side: number): Group {
  const eye = new Group();
  const lash = new Mesh(
    new TorusGeometry(0.058, 0.009, 8, 24, Math.PI),
    matte(COLORS.hair),
  );
  lash.position.set(0, -0.006, 0.012);
  lash.scale.y = 0.66;
  eye.position.copy(facePoint(side * 0.45, -0.04));
  eye.rotation.y = side * 0.42;
  eye.scale.setScalar(EYE_SCALE);
  eye.add(
    ball([0.058, 0.036, 0.02], matte(COLORS.eyeWhites, 0.4), [0, 0, 0]),
    ball([0.034, 0.035, 0.014], matte(COLORS.eyes, 0.2), [
      side * -0.004,
      0,
      0.012,
    ]),
    ball([0.01, 0.011, 0.006], matte("#ffffff", 0.3), [0.012, 0.014, 0.023]),
    lash,
  );
  return eye;
}

/** A closed, slightly upturned mouth. */
function createMouth(): Group {
  const mouth = new Group();
  const lips = matte(COLORS.lips, 0.6);
  const lipLine = new Mesh(
    new TorusGeometry(0.15, 0.0055, 8, 32, Math.PI * 0.42),
    matte(COLORS.lipLine),
  );
  lipLine.position.set(0, 0.148, 0.019);
  lipLine.rotation.z = Math.PI * 1.29;
  mouth.add(
    ball([0.08, 0.018, 0.016], lips, [0, 0.011, 0]),
    ball([0.07, 0.024, 0.021], lips, [0, -0.014, 0]),
    lipLine,
  );
  mouth.position.copy(facePoint(0, -0.59));
  mouth.position.z += 0.004;
  mouth.rotation.x = 0.25;
  return mouth;
}

function createHead() {
  const group = new Group();
  const skin = matte(COLORS.skin, 0.65);
  const hair = matte(COLORS.hair, 0.6);
  const faceMaterial = matte("#ffffff", 0.7);
  faceMaterial.vertexColors = true;
  const skinColor = new Color(COLORS.skin);
  const beardColor = new Color(COLORS.beard);
  const eyes = [createEye(-1), createEye(1)];

  group.add(
    createFace(faceMaterial, (yaw, pitch) =>
      skinColor.clone().lerp(beardColor, beardDensity(yaw, pitch)),
    ),
    createHair(hair),
    createMouth(),
    ...eyes,
  );

  for (const side of [-1, 1]) {
    const brow = ball([0.096, 0.028, 0.022], hair, [0, 0, 0]);
    brow.position.copy(facePoint(side * 0.45, 0.115));
    brow.rotation.set(0, side * 0.45, side * -0.09);
    const ear = ball([0.045, 0.1, 0.07], skin, [side * 0.4, -0.08, -0.02]);
    ear.rotation.z = side * -0.12;
    group.add(brow, ear);
  }
  return { group, eyes };
}

function createSeatedBody(): Group {
  const group = new Group();
  const hoodie = matte(COLORS.hoodie);
  const trim = matte(COLORS.hoodieTrim);
  const jeans = matte(COLORS.jeans);
  const shoes = matte(COLORS.shoes);
  const soles = matte(COLORS.soles);

  const hood = new Mesh(new TorusGeometry(0.25, 0.1, 16, 40), hoodie);
  hood.position.set(0, 1.33, -0.05);
  hood.rotation.x = Math.PI / 2 + 0.2;
  hood.castShadow = true;
  group.add(ball([0.4, 0.48, 0.32], hoodie, [0, 1.0, 0]), hood);

  for (const side of [-1, 1]) {
    const hip = new Vector3(side * 0.17, 0.72, 0.05);
    const knee = new Vector3(side * 0.2, 0.7, 0.5);
    const ankle = new Vector3(side * 0.2, 0.2, 0.52);
    const thigh = limb(0.45, 0.15, jeans);
    const shin = limb(0.42, 0.12, jeans);
    stretchBetween(thigh, hip, knee);
    stretchBetween(shin, knee, ankle);

    const hoodieString = limb(0.16, 0.014, trim);
    hoodieString.position.set(side * 0.09, 1.16, 0.31);
    hoodieString.rotation.x = -0.25;
    group.add(
      thigh,
      shin,
      hoodieString,
      roundedBox([0.21, 0.15, 0.36], 0.07, shoes, [side * 0.2, 0.11, 0.58]),
      roundedBox([0.23, 0.07, 0.4], 0.03, soles, [side * 0.2, 0.035, 0.58]),
    );
  }
  return group;
}

function createWatch(): Group {
  const watch = new Group();
  const strap = cylinder(0.108, 0.06, matte(COLORS.watchStrap), [0, 0, 0]);
  const face = cylinder(
    0.055,
    0.03,
    matte(COLORS.watchFace, 0.3),
    [0, 0, 0.11],
  );
  face.rotation.x = Math.PI / 2;
  watch.add(strap, face);
  watch.position.y = 0.1;
  return watch;
}

export function createCharacter(): Character {
  const group = new Group();
  const skin = matte(COLORS.skin, 0.65);
  const sleeve = matte(COLORS.hoodie);
  const head = createHead();
  const neck = new Group();
  neck.position.set(0, 1.4, 0);
  head.group.position.y = 0.67;
  neck.add(cylinder(0.145, 0.36, skin, [0, 0.02, 0]), head.group);

  const leftArm = createArm(
    new Vector3(0.33, 1.24, 0.02),
    new Vector3(1, -0.8, -0.3),
    sleeve,
    skin,
  );
  leftArm.forearm.add(createWatch());
  const rightArm = createArm(
    new Vector3(-0.33, 1.24, 0.02),
    new Vector3(-1, -0.8, -0.3),
    sleeve,
    skin,
  );
  group.add(createSeatedBody(), neck, leftArm.group, rightArm.group);

  function pose(seconds: number, greeting: number) {
    const typing = 1 - greeting;
    const breathing = Math.sin(seconds * 1.8) * 0.008;
    const glance = Math.sin(seconds * 0.7) * 0.08;

    neck.position.y = 1.4 + breathing;
    neck.rotation.set(
      MathUtils.lerp(0.2 + Math.sin(seconds * 2.4) * 0.02, -0.02, greeting),
      MathUtils.lerp(glance, 0.42, greeting),
      Math.sin(seconds * 3) * 0.05 * greeting,
    );

    const isBlinking =
      seconds % BLINK_EVERY_SECONDS > BLINK_EVERY_SECONDS - BLINK_SECONDS;
    for (const eye of head.eyes) {
      eye.scale.y = EYE_SCALE * (isBlinking ? 0.12 : 1);
    }

    const keyPress = (offset: number) =>
      Math.max(Math.sin(seconds * 15 + offset), 0) * 0.045 * typing;
    const waveSwing = Math.sin(seconds * 9) * 0.1;
    const wavingHand = WAVING_HAND.clone().add(
      new Vector3(waveSwing, -Math.abs(waveSwing) * 0.3, 0),
    );
    const leftHand = TYPING_HAND.left.clone();
    leftHand.x += Math.sin(seconds * 4) * 0.03;
    leftHand.y += keyPress(0);
    const rightHand = TYPING_HAND.right.clone();
    rightHand.x += Math.sin(seconds * 3.3) * 0.03 * typing;
    rightHand.y += keyPress(Math.PI);

    leftArm.reachFor(leftHand.lerp(wavingHand, greeting));
    rightArm.reachFor(rightHand);
  }

  return { group, pose };
}
