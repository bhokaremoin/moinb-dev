import {
  DirectionalLight,
  type Group,
  HemisphereLight,
  MathUtils,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";

import { createAnimationLoop } from "../scene-kit/animation-loop";
import { drawsWithoutGraphicsCard } from "../scene-kit/graphics-card";
import { addReflections, disposeMeshes } from "../scene-kit/scene-surroundings";
import {
  launchAt,
  scrollProgress,
  sectionPresence,
} from "./background-timeline";
import { createGraphicsCardModel } from "./graphics-card-model";
import { createRocketModel } from "./rocket-model";

const MAX_PIXEL_RATIO = 1.5;
const SIMPLIFIED_PIXEL_RATIO = 0.5;
const CAMERA_DISTANCE = 20;
const FIELD_OF_VIEW = 25;
// Below 1 an object scrolls slower than the page, which makes it look further away.
const SCROLL_DEPTH = 0.75;
/** Where each object is across the page column (0 to 1), and its size for the column's width. */
const GRAPHICS_CARD = { across: 0.98, sizeShare: 0.138 };
const ROCKET = { across: 0.7, sizeShare: 0.115 };

export type BackgroundSections = {
  experience: HTMLElement;
  contact: HTMLElement;
};

export type BackgroundScene = {
  play: () => void;
  pause: () => void;
  /** Draws the objects at rest where they are now, for visitors who prefer reduced motion. */
  drawStill: () => void;
  dispose: () => void;
};

function addLights(scene: Scene) {
  const key = new DirectionalLight("#fff4e6", 2);
  key.position.set(3, 6, 5);
  const rim = new DirectionalLight("#8fa3ff", 1.6);
  rim.position.set(-4, 3, -4);
  scene.add(new HemisphereLight("#ffffff", "#aab4e8", 0.8), key, rim);
}

/** Throws when the browser cannot create a WebGL context. */
export function createBackgroundScene(
  canvas: HTMLCanvasElement,
  { experience, contact }: BackgroundSections,
  onContextLost: () => void,
): BackgroundScene {
  const isSimplified = drawsWithoutGraphicsCard();
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isSimplified,
  });
  renderer.setPixelRatio(
    isSimplified
      ? SIMPLIFIED_PIXEL_RATIO
      : Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO),
  );

  const scene = new Scene();
  addLights(scene);
  const removeReflections = addReflections(scene, renderer);
  const graphicsCard = createGraphicsCardModel();
  const rocket = createRocketModel();
  scene.add(graphicsCard.group, rocket.group);

  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
  camera.position.z = CAMERA_DISTANCE;
  const visibleHeight =
    2 * CAMERA_DISTANCE * Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2));

  let secondsElapsed = 0;
  let secondsAtRocket = 0;
  let isCanvasEmpty = false;

  function resizeToCanvas() {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  }

  /** Puts a group at a point of the window, given in pixels. */
  function placeAt(group: Group, x: number, y: number, pixelsPerUnit: number) {
    const unitsPerPixel = visibleHeight / canvas.clientHeight;
    group.position.set(
      (x - canvas.clientWidth / 2) * unitsPerPixel,
      (canvas.clientHeight / 2 - y) * unitsPerPixel,
      0,
    );
    group.scale.setScalar(pixelsPerUnit * unitsPerPixel);
  }

  function draw(frameSeconds: number, isStill: boolean) {
    const windowHeight = canvas.clientHeight;
    const depth = isStill ? 1 : SCROLL_DEPTH;
    const driftedOut = (presence: number) =>
      isStill ? 0 : (1 - presence) * canvas.clientWidth * 0.5;
    secondsElapsed += frameSeconds;

    const experienceBox = experience.getBoundingClientRect();
    const experienceMiddle = experienceBox.top + experienceBox.height / 2;
    const cardPresence = sectionPresence(experienceMiddle, windowHeight);
    graphicsCard.group.visible = isStill || cardPresence > 0;
    placeAt(
      graphicsCard.group,
      experienceBox.left +
        experienceBox.width * GRAPHICS_CARD.across +
        driftedOut(cardPresence),
      windowHeight / 2 + (experienceMiddle - windowHeight / 2) * depth,
      experienceBox.width * GRAPHICS_CARD.sizeShare,
    );
    graphicsCard.update(
      secondsElapsed,
      isStill
        ? 1
        : MathUtils.smoothstep(
            scrollProgress(experienceMiddle, windowHeight),
            0.25,
            0.7,
          ),
    );

    // The launch pad stands on the contact box, so it scrolls exactly with it.
    const contactBox = contact.getBoundingClientRect();
    const isRocketInView = contactBox.top < windowHeight;
    const rocketSize = contactBox.width * ROCKET.sizeShare;
    secondsAtRocket = isRocketInView ? secondsAtRocket + frameSeconds : 0;
    rocket.group.visible = contactBox.top < windowHeight + rocketSize * 3;
    placeAt(
      rocket.group,
      contactBox.left + contactBox.width * ROCKET.across,
      contactBox.top,
      rocketSize,
    );
    rocket.update(
      secondsElapsed,
      launchAt(secondsAtRocket),
      windowHeight / rocketSize,
    );

    const hasNothingToDraw =
      !graphicsCard.group.visible && !rocket.group.visible;
    if (hasNothingToDraw && isCanvasEmpty) return;
    renderer.render(scene, camera);
    isCanvasEmpty = hasNothingToDraw;
  }

  const loop = createAnimationLoop((frameSeconds) => draw(frameSeconds, false));
  const resizeObserver = new ResizeObserver(resizeToCanvas);
  resizeObserver.observe(canvas);
  canvas.addEventListener("webglcontextlost", onContextLost);
  resizeToCanvas();

  return {
    play: loop.play,
    pause: loop.pause,
    drawStill: () => draw(0, true),
    dispose: () => {
      loop.pause();
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      disposeMeshes(scene);
      removeReflections();
      renderer.dispose();
    },
  };
}
