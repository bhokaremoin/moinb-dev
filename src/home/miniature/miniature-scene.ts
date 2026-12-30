import {
  DirectionalLight,
  HemisphereLight,
  LineSegments,
  MathUtils,
  Mesh,
  type Material,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { createCharacter } from "./character";
import { restAfterFrame } from "./frame-pacing";
import { createLaboratory } from "./laboratory";
import {
  type GreetingKind,
  greetingSeconds,
  type Performance,
  performanceAt,
  workRoutineAt,
} from "./performance-timeline";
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
// Browsers pause animation frames in hidden tabs; without a cap the next frame would jump ahead.
// It is long enough for slow devices, which draw few frames, to keep the right pace.
const MAX_FRAME_SECONDS = 0.5;
// When all the code is typed and both holographic windows are out.
const STILL_SECONDS_TYPING = 5.95;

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

/** Without a usable graphics card the browser draws WebGL on the processor, many times slower. */
function drawsWithoutGraphicsCard(): boolean {
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context === null;
}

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
  // Metal looks black without surroundings to reflect.
  const environmentGenerator = new PMREMGenerator(renderer);
  const reflections = environmentGenerator.fromScene(new RoomEnvironment());
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.4;
  environmentGenerator.dispose();
  const character = createCharacter();
  const laboratory = createLaboratory();
  const workspace = createWorkspace();
  workspace.workstation.rotation.y = DESK_DIRECTION;
  workspace.workstation.position.copy(WORKING_SPOT);
  scene.add(
    laboratory.group,
    character.group,
    workspace.surroundings,
    workspace.workstation,
  );

  const camera = new PerspectiveCamera(28, 1, 0.1, 30);
  camera.position.set(0, 3.4, 8.6);
  camera.lookAt(0, 1.17, 0);

  let frameRequest: number | undefined;
  let restTimer: number | undefined;
  let hasRested = false;
  let previousFrameMs: number | undefined;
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
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function requestFrame() {
    frameRequest = requestAnimationFrame(advanceFrame);
  }

  function advanceFrame(nowMs: number) {
    const msSincePreviousFrame = nowMs - (previousFrameMs ?? nowMs);
    const restMs = restAfterFrame(msSincePreviousFrame);
    if (restMs > 0 && !hasRested) {
      hasRested = true;
      restTimer = window.setTimeout(requestFrame, restMs);
      return;
    }
    hasRested = false;

    const frameSeconds = Math.min(
      msSincePreviousFrame / 1000,
      MAX_FRAME_SECONDS,
    );
    previousFrameMs = nowMs;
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
    requestFrame();
  }

  function pause() {
    if (frameRequest !== undefined) cancelAnimationFrame(frameRequest);
    window.clearTimeout(restTimer);
    frameRequest = undefined;
    hasRested = false;
    previousFrameMs = undefined;
  }

  const resizeObserver = new ResizeObserver(resizeToCanvas);
  resizeObserver.observe(canvas);
  canvas.addEventListener("webglcontextlost", onContextLost);
  draw(performanceAt(0, greetingKind));
  resizeToCanvas();

  return {
    play: () => {
      if (frameRequest === undefined) requestFrame();
    },
    pause,
    greetAgain: () => {
      if (!isWaving) shouldGreetAgain = true;
    },
    drawStill: () => {
      secondsTyping = STILL_SECONDS_TYPING;
      draw({ facingVisitor: 1, waving: 1, lookingAround: 0, deskArrival: 1 });
    },
    dispose: () => {
      pause();
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      scene.traverse((object) => {
        if (!(object instanceof Mesh || object instanceof LineSegments)) return;
        object.geometry.dispose();
        (object.material as Material).dispose();
      });
      reflections.dispose();
      renderer.dispose();
    },
  };
}
