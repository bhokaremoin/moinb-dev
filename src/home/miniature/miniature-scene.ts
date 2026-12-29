import {
  DirectionalLight,
  Group,
  HemisphereLight,
  LineSegments,
  Mesh,
  type Material,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Scene,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { createCharacter } from "./character";
import {
  GREETING_SECONDS,
  greetingAmount,
  projectPieceSize,
} from "./performance-timeline";
import { createWorkspace } from "./workspace";

const MAX_PIXEL_RATIO = 2;
// Browsers pause animation frames in hidden tabs; without a cap the next frame would jump ahead.
const MAX_FRAME_SECONDS = 0.1;

export type MiniatureScene = {
  play: () => void;
  pause: () => void;
  greet: () => void;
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
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.shadowMap.enabled = true;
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
  const workspace = createWorkspace();
  const screenLight = new PointLight("#9fb2ff", 0.35, 2);
  screenLight.position.set(0, 1.3, 0.75);
  const diorama = new Group();
  diorama.rotation.y = -0.5;
  diorama.add(character.group, workspace.group, screenLight);
  scene.add(diorama);

  const camera = new PerspectiveCamera(28, 1, 0.1, 30);
  camera.position.set(0, 3.1, 8);
  camera.lookAt(-0.1, 1.04, 0);

  let frameRequest: number | undefined;
  let previousFrameMs: number | undefined;
  let secondsElapsed = 0;
  let secondsTyping = 0;
  let secondsSinceGreeting = GREETING_SECONDS;

  function draw(greeting: number) {
    character.pose(secondsElapsed, greeting);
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

  function advanceFrame(nowMs: number) {
    const frameSeconds = Math.min(
      (nowMs - (previousFrameMs ?? nowMs)) / 1000,
      MAX_FRAME_SECONDS,
    );
    previousFrameMs = nowMs;
    secondsElapsed += frameSeconds;

    const wasGreeting = secondsSinceGreeting < GREETING_SECONDS;
    secondsSinceGreeting += frameSeconds;
    if (!wasGreeting) {
      secondsTyping += frameSeconds;
    } else if (secondsSinceGreeting >= GREETING_SECONDS) {
      onGreetingChange(false);
    }

    workspace.updateHologram(secondsElapsed, (index) =>
      projectPieceSize(index, secondsTyping),
    );
    draw(greetingAmount(secondsSinceGreeting));
    frameRequest = requestAnimationFrame(advanceFrame);
  }

  function pause() {
    if (frameRequest !== undefined) cancelAnimationFrame(frameRequest);
    frameRequest = undefined;
    previousFrameMs = undefined;
  }

  const resizeObserver = new ResizeObserver(resizeToCanvas);
  resizeObserver.observe(canvas);
  canvas.addEventListener("webglcontextlost", onContextLost);
  workspace.updateHologram(0, () => 0);
  character.pose(0, 0);
  resizeToCanvas();

  return {
    play: () => {
      frameRequest ??= requestAnimationFrame(advanceFrame);
    },
    pause,
    greet: () => {
      if (secondsSinceGreeting < GREETING_SECONDS) return;
      secondsSinceGreeting = 0;
      onGreetingChange(true);
    },
    drawStill: () => {
      workspace.updateHologram(0, () => 1);
      draw(1);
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
