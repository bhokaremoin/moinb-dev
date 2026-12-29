import {
  Group,
  MathUtils,
  Mesh,
  type MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";

import { createArm } from "./arm";
import { ball, limb, matte, roundedBox, stretchBetween } from "./mesh-builders";

const HEAD_RADIUS = 0.52;
const BLINK_EVERY_SECONDS = 3.7;
const BLINK_SECONDS = 0.14;

const COLORS = {
  skin: "#c98d66",
  blush: "#c4775a",
  hair: "#1d1715",
  eyes: "#17130f",
  hoodie: "#3f5be0",
  hoodieTrim: "#e8ecfb",
  trousers: "#2a3042",
  shoes: "#f2f3f7",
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

function onFace(yaw: number, pitch: number): [number, number, number] {
  return [
    Math.sin(yaw) * Math.cos(pitch) * HEAD_RADIUS,
    Math.sin(pitch) * HEAD_RADIUS,
    Math.cos(yaw) * Math.cos(pitch) * HEAD_RADIUS * 0.96,
  ];
}

function createHair(hair: MeshStandardMaterial): Group {
  const group = new Group();
  const cap = new Mesh(
    new SphereGeometry(HEAD_RADIUS * 1.06, 48, 32, 0, Math.PI * 2, 0, 1.62),
    hair,
  );
  cap.rotation.x = -0.62;
  cap.castShadow = true;
  group.add(cap);

  const quiffTufts: [x: number, y: number, z: number, size: number][] = [
    [-0.3, 0.4, 0.27, 0.15],
    [-0.14, 0.47, 0.32, 0.18],
    [0.06, 0.5, 0.32, 0.2],
    [0.25, 0.44, 0.27, 0.17],
  ];
  for (const [x, y, z, size] of quiffTufts) {
    const tuft = ball([size * 1.15, size * 0.8, size], hair, [x, y, z]);
    tuft.rotation.z = -0.25;
    group.add(tuft);
  }
  return group;
}

function createHead(skin: MeshStandardMaterial) {
  const group = new Group();
  const hair = matte(COLORS.hair, 0.6);
  const eyeMaterial = matte(COLORS.eyes, 0.2);
  const highlight = matte("#ffffff", 0.3);
  const blush = matte(COLORS.blush);

  group.add(
    ball(
      [HEAD_RADIUS, HEAD_RADIUS * 0.97, HEAD_RADIUS * 0.96],
      skin,
      [0, 0, 0],
    ),
    createHair(hair),
    ball([0.05, 0.045, 0.05], skin, onFace(0, -0.12)),
  );

  const eyes = [-1, 1].map((side) => {
    const eye = new Group();
    eye.position.set(...onFace(side * 0.36, 0.02));
    eye.rotation.y = side * 0.36;
    eye.add(
      ball([0.052, 0.074, 0.025], eyeMaterial, [0, 0, 0]),
      ball([0.017, 0.02, 0.01], highlight, [0.016, 0.028, 0.022]),
    );
    return eye;
  });
  group.add(...eyes);

  for (const side of [-1, 1]) {
    const brow = limb(0.1, 0.018, hair);
    brow.position.set(...onFace(side * 0.37, 0.3));
    brow.rotation.set(0, side * 0.37, Math.PI / 2 - side * 0.12);
    group.add(
      brow,
      ball([0.07, 0.11, 0.08], skin, [side * HEAD_RADIUS, -0.03, 0]),
      ball([0.065, 0.04, 0.015], blush, onFace(side * 0.58, -0.24)),
    );
  }

  const smile = new Mesh(
    new TorusGeometry(0.095, 0.015, 10, 28, Math.PI * 0.8),
    eyeMaterial,
  );
  smile.position.set(...onFace(0, -0.27));
  smile.rotation.set(0.25, 0, Math.PI * 1.1);
  group.add(smile);

  return { group, eyes };
}

function createSeatedBody(): Group {
  const group = new Group();
  const hoodie = matte(COLORS.hoodie);
  const trim = matte(COLORS.hoodieTrim);
  const trousers = matte(COLORS.trousers);
  const shoes = matte(COLORS.shoes);

  const hood = new Mesh(new TorusGeometry(0.25, 0.1, 16, 40), hoodie);
  hood.position.set(0, 1.36, -0.04);
  hood.rotation.x = Math.PI / 2 + 0.2;
  hood.castShadow = true;
  group.add(ball([0.4, 0.48, 0.32], hoodie, [0, 1.0, 0]), hood);

  for (const side of [-1, 1]) {
    const hip = new Vector3(side * 0.17, 0.72, 0.05);
    const knee = new Vector3(side * 0.2, 0.7, 0.5);
    const ankle = new Vector3(side * 0.2, 0.2, 0.52);
    const thigh = limb(0.45, 0.15, trousers);
    const shin = limb(0.42, 0.12, trousers);
    stretchBetween(thigh, hip, knee);
    stretchBetween(shin, knee, ankle);

    const hoodieString = limb(0.16, 0.014, trim);
    hoodieString.position.set(side * 0.09, 1.16, 0.31);
    hoodieString.rotation.x = -0.25;
    group.add(
      thigh,
      shin,
      hoodieString,
      roundedBox([0.2, 0.15, 0.36], 0.07, shoes, [side * 0.2, 0.08, 0.58]),
    );
  }
  return group;
}

export function createCharacter(): Character {
  const group = new Group();
  const skin = matte(COLORS.skin, 0.65);
  const sleeve = matte(COLORS.hoodie);
  const head = createHead(skin);
  const neck = new Group();
  neck.position.set(0, 1.4, 0);
  head.group.position.y = 0.46;
  neck.add(head.group);

  const leftArm = createArm(
    new Vector3(0.33, 1.24, 0.02),
    new Vector3(1, -0.8, -0.3),
    sleeve,
    skin,
  );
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
      eye.scale.y = isBlinking ? 0.12 : 1;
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
