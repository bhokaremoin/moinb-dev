import {
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";

import { createAnimationLoop } from "@/scene-kit/animation-loop";
import { drawsWithoutGraphicsCard } from "@/scene-kit/graphics-card";
import { addReflections, disposeMeshes } from "@/scene-kit/scene-surroundings";
import { createCharacter } from "./character";
import { createLaboratory } from "./laboratory";
import {
  type GreetingKind,
  greetingSeconds,
  type Performance,
  performanceAt,
  workRoutineAt,
} from "./performance-timeline";
import { createStationHull } from "./station-hull";
import { createWorkspace, HOLOGRAM_SPOT } from "./workspace";

const MAX_PIXEL_RATIO = 2;
// Turned away and to the side, so visitors look over Jarvis's shoulder at the screens.
const DESK_DIRECTION = 2.35;
const GREETING_SPOT = new Vector3(0, 0, 0.3);
const WORKING_SPOT = new Vector3(-0.55, 0, 0.3);
const HOLOGRAM_DIRECTION = Math.atan2(
  HOLOGRAM_SPOT.x - WORKING_SPOT.x,
  HOLOGRAM_SPOT.z - WORKING_SPOT.z,
);
// When all the code is typed and both holographic windows are out.
const STILL_SECONDS_TYPING = 5.95;

const CAMERA = { aimsAt: 1.6, tilt: 0.256, fieldOfView: 28 };
/** Half the size that must fit in the picture. Phones crop the ends of the station's sides. */
const STATION_REACH = { width: 3.6, phoneWidth: 2.95, height: 2.8 };
const PHONE_WIDTH = 640;

export type MiniatureScene = {
  play: () => void;
  pause: () => void;
  /** Turns to the visitor and waves, as soon as the current move is finished. */
  greetAgain: () => void;
  /** Draws a single still of the character waving, for visitors who prefer reduced motion. */
  drawStill: () => void;
  dispose: () => void;
};

type SceneCallbacks = {
  onGreetingChange: (isGreeting: boolean) => void;
  onContextLost: () => void;
};

function addLights(scene: Scene) {
  const key = new DirectionalLight("#fff4e6", 2);
  key.position.set(3, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, {
    left: -2.6,
    right: 2.6,
    top: 3,
    bottom: -2,
  });
  const rim = new DirectionalLight("#8fa3ff", 1.6);
  rim.position.set(-4, 3, -4);
  scene.add(new HemisphereLight("#ffffff", "#aab4e8", 0.8), key, rim);
}

/** Throws when the browser cannot create a WebGL context. */
export function createMiniatureScene(
  canvas: HTMLCanvasElement,
  { onGreetingChange, onContextLost }: SceneCallbacks,
): MiniatureScene {
  const isSimplified = drawsWithoutGraphicsCard();
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isSimplified,
  });
  renderer.setPixelRatio(
    isSimplified ? 1 : Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO),
  );
  renderer.shadowMap.enabled = !isSimplified;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  addLights(scene);
  const removeReflections = addReflections(scene, renderer);
  const character = createCharacter();
  const hull = createStationHull();
  const laboratory = createLaboratory();
  const workspace = createWorkspace();
  workspace.workstation.rotation.y = DESK_DIRECTION;
  workspace.workstation.position.copy(WORKING_SPOT);
  scene.add(
    hull.group,
    laboratory.group,
    character.group,
    workspace.surroundings,
    workspace.workstation,
  );

  const camera = new PerspectiveCamera(CAMERA.fieldOfView, 1, 0.1, 40);

  let secondsElapsed = 0;
  let secondsTyping = 0;
  let greetingKind: GreetingKind = "intro";
  let secondsSinceGreeting = 0;
  let isWaving = false;
  let shouldGreetAgain = false;

  function draw({
    facingVisitor,
    waving,
    lookingAround,
    deskArrival,
  }: Performance) {
    const routine = workRoutineAt(secondsTyping);
    const workDirection = MathUtils.lerp(
      DESK_DIRECTION,
      HOLOGRAM_DIRECTION,
      routine.shaping,
    );
    hull.update(secondsElapsed);
    laboratory.update(secondsElapsed, deskArrival);
    workspace.update({
      seconds: secondsElapsed,
      secondsTyping,
      deskArrival,
      routine,
    });
    character.group.rotation.y = (1 - facingVisitor) * workDirection;
    character.group.position.lerpVectors(
      GREETING_SPOT,
      WORKING_SPOT,
      MathUtils.smoothstep(deskArrival, 0, 0.8),
    );
    character.pose(secondsElapsed, {
      waving,
      working: 1 - facingVisitor,
      lookingAround,
      routine,
    });
    renderer.render(scene, camera);
  }

  function resizeToCanvas() {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    const halfWidth =
      clientWidth < PHONE_WIDTH
        ? STATION_REACH.phoneWidth
        : STATION_REACH.width;
    const halfHeight = Math.max(
      halfWidth / camera.aspect,
      STATION_REACH.height,
    );
    const distance =
      halfHeight / Math.tan(MathUtils.degToRad(CAMERA.fieldOfView / 2));
    camera.position.set(0, CAMERA.aimsAt + CAMERA.tilt * distance, distance);
    camera.lookAt(0, CAMERA.aimsAt, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  const loop = createAnimationLoop(
    (frameSeconds) => {
      secondsElapsed += frameSeconds;

      secondsSinceGreeting += frameSeconds;

      const isAtWork = secondsSinceGreeting >= greetingSeconds(greetingKind);
      if (isAtWork) secondsTyping += frameSeconds;
      if (isAtWork && shouldGreetAgain) {
        shouldGreetAgain = false;
        greetingKind = "again";
        secondsSinceGreeting = 0;
      }

      const performance = performanceAt(secondsSinceGreeting, greetingKind);
      if (isWaving !== performance.waving > 0) {
        isWaving = !isWaving;
        onGreetingChange(isWaving);
      }
      draw(performance);
    },
    { hasGraphicsCard: !isSimplified },
  );

  const resizeObserver = new ResizeObserver(resizeToCanvas);
  resizeObserver.observe(canvas);
  canvas.addEventListener("webglcontextlost", onContextLost);
  draw(performanceAt(0, greetingKind));
  resizeToCanvas();

  return {
    play: loop.play,
    pause: loop.pause,
    greetAgain: () => {
      if (!isWaving) shouldGreetAgain = true;
    },
    drawStill: () => {
      secondsTyping = STILL_SECONDS_TYPING;
      draw({ facingVisitor: 1, waving: 1, lookingAround: 0, deskArrival: 1 });
    },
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
