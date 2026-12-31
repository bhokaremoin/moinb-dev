import {
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";

import { createAnimationLoop } from "../scene-kit/animation-loop";
import { drawsWithoutGraphicsCard } from "../scene-kit/graphics-card";
import { addReflections, disposeMeshes } from "../scene-kit/scene-surroundings";
import { planetAt } from "./background-timeline";
import { createCable } from "./cable";
import { type PagePoint, routeCable, type StopBox } from "./cable-route";
import { isDaytime, watchDaylight } from "./daylight";
import { createSky } from "./sky";
import { createStars } from "./stars";
import type { StationKind } from "./station-kinds";
import { updateVisit } from "./station-visit";
import { createStation } from "./stations/create-station";

const MAX_PIXEL_RATIO = 1.5;
const SIMPLIFIED_PIXEL_RATIO = 0.75;
const FIELD_OF_VIEW = 20;
/** At depth 0 the scene moves exactly with the page: this many pixels are one unit. */
const PIXELS_PER_UNIT = 100;
const WIDE_PAGE = 1024;
const STAR_COUNT = { wide: 1100, narrow: 500 };
// The same view from slightly above as the hero has.
const STATION_TILT = 0.3;
const STATION_DIRECTION = -0.5;
/** Room for a station's floor in its spot, in units of half the floor's width. */
const FLOOR_WIDTH = 2.25;
const BELOW_GROUND = 0.55;
/** The cable is lit down to this share of the window's height. */
const READING_LINE = 0.62;
const STILL_SECONDS = 5;
const POINTER_REACH = { x: 0.75, y: 0.45 };

export type BackgroundScene = {
  play: () => void;
  pause: () => void;
  /** Draws the scene at rest where the page is now, for visitors who prefer reduced motion. */
  drawStill: () => void;
  dispose: () => void;
};

type PageMarkers = {
  cableStart: HTMLElement;
  stationSpots: HTMLElement[];
};

function addLights(scene: Scene) {
  const key = new DirectionalLight("#fff0e0", 2);
  key.position.set(3, 6, 5);
  const rim = new DirectionalLight("#8fa3ff", 2);
  rim.position.set(-4, 3, -4);
  const surroundings = new HemisphereLight("#ffffff", "#8f9ee8", 0.8);
  scene.add(surroundings, key, rim);
  return surroundings;
}

/** Moves a value towards its target, equally fast at any frame rate. */
function follow(
  current: number,
  target: number,
  speed: number,
  seconds: number,
) {
  return MathUtils.damp(current, target, speed, seconds);
}

/** Throws when the browser cannot create a WebGL context. */
export function createBackgroundScene(
  canvas: HTMLCanvasElement,
  { cableStart, stationSpots }: PageMarkers,
  onContextLost: () => void,
): BackgroundScene {
  const isSimplified = drawsWithoutGraphicsCard();
  const renderer = new WebGLRenderer({ canvas, antialias: !isSimplified });
  const pixelRatio = isSimplified
    ? SIMPLIFIED_PIXEL_RATIO
    : Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  renderer.setPixelRatio(pixelRatio);

  const scene = new Scene();
  const surroundings = addLights(scene);
  const removeReflections = addReflections(scene, renderer);
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 200);
  const sky = createSky(isSimplified);
  const stars = createStars(
    window.innerWidth >= WIDE_PAGE ? STAR_COUNT.wide : STAR_COUNT.narrow,
  );
  const cable = createCable();
  const stops = stationSpots.map((spot) => {
    const station = createStation(spot.dataset.station as StationKind);
    const place = new Group();
    place.rotation.x = STATION_TILT;
    place.add(station.group);
    scene.add(place);
    return { spot, station, place, secondsInView: 0 };
  });
  scene.add(sky.mesh, stars.points, cable.group);

  let secondsElapsed = 0;
  let pageHeight = 1;
  let scrolled = 0;
  let reached = 0;
  let daylight = isDaytime() ? 1 : 0;
  const pointer = { x: 0, y: 0 };
  const cameraShift = { x: 0, y: 0 };

  const toScene = ({ x, y }: PagePoint, depth = 0) =>
    new Vector3(
      (x - canvas.clientWidth / 2) / PIXELS_PER_UNIT,
      -y / PIXELS_PER_UNIT,
      depth / PIXELS_PER_UNIT,
    );

  /** Puts everything where the page has kept room for it. */
  function measurePage() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width === 0 || height === 0) return;
    pageHeight = document.documentElement.scrollHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z =
      height /
      PIXELS_PER_UNIT /
      2 /
      Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2));
    camera.updateProjectionMatrix();
    sky.resize(width, height);
    stars.resize(width, height, pixelRatio);
    stars.scatter({
      width: width / PIXELS_PER_UNIT,
      height: height / PIXELS_PER_UNIT,
      pageHeight: pageHeight / PIXELS_PER_UNIT,
      cameraDistance: camera.position.z,
    });

    const stopBoxes: StopBox[] = [];
    for (const { spot, station, place } of stops) {
      const box = spot.getBoundingClientRect();
      place.visible = box.width > 0;
      if (!place.visible) continue;
      const size = Math.min(
        box.width / FLOOR_WIDTH,
        box.height / (station.height + BELOW_GROUND),
      );
      const bottom = box.bottom + window.scrollY;
      const x = box.left + box.width / 2;
      const ground = bottom - size * BELOW_GROUND;
      place.position.copy(toScene({ x, y: ground }));
      place.scale.setScalar(size / PIXELS_PER_UNIT);
      stopBoxes.push({
        x,
        ground,
        top: ground - size * station.height,
        bottom,
        floorReach: size,
      });
    }
    const start = cableStart.getBoundingClientRect();
    const route = routeCable(
      { x: start.left + start.width / 2, y: start.top + window.scrollY },
      stopBoxes,
      width,
    );
    cable.lay(route.map(({ x, y, depth }) => toScene({ x, y }, depth)));
  }

  /**
   * Moves the camera sideways without moving anything at depth 0, so stations stay in their
   * spots while the stars behind them shift.
   */
  function shiftCamera() {
    camera.updateProjectionMatrix();
    const { elements } = camera.projectionMatrix;
    elements[8] = (-elements[0] * cameraShift.x) / camera.position.z;
    elements[9] = (-elements[5] * cameraShift.y) / camera.position.z;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  function draw(frameSeconds: number, isStill: boolean) {
    const windowHeight = canvas.clientHeight;
    const scrollable = Math.max(pageHeight - windowHeight, 1);
    const progress = MathUtils.clamp(window.scrollY / scrollable, 0, 1);
    const moveTo = (current: number, target: number, speed: number) =>
      isStill ? target : follow(current, target, speed, frameSeconds);
    secondsElapsed = isStill ? STILL_SECONDS : secondsElapsed + frameSeconds;

    scrolled = moveTo(scrolled, progress, 6);
    daylight = moveTo(daylight, isDaytime() ? 1 : 0, 3.5);
    cameraShift.x = moveTo(cameraShift.x, pointer.x * POINTER_REACH.x, 3);
    cameraShift.y = moveTo(cameraShift.y, pointer.y * POINTER_REACH.y, 3);
    camera.position.x = cameraShift.x;
    camera.position.y =
      -(window.scrollY + windowHeight / 2) / PIXELS_PER_UNIT + cameraShift.y;
    shiftCamera();

    const readingHeight =
      -(window.scrollY + windowHeight * READING_LINE) / PIXELS_PER_UNIT;
    const hasReachedEnd = progress > 0.985;
    reached = moveTo(
      reached,
      hasReachedEnd ? 1 : cable.shareAtHeight(readingHeight),
      5,
    );
    const planet = planetAt(scrolled, canvas.clientWidth >= WIDE_PAGE);
    surroundings.intensity = 0.8 + daylight * 0.9;
    sky.update({
      seconds: secondsElapsed,
      progress: scrolled,
      planet,
      daylight,
    });
    stars.update(secondsElapsed, planet, daylight);
    cable.update(secondsElapsed, reached, daylight);

    stops.forEach((stop, index) => {
      const { left, width, top, bottom } = stop.spot.getBoundingClientRect();
      const isInView =
        width > 0 && left >= 0 && bottom > 0 && top < windowHeight;
      updateVisit(stop, { isInView, frameSeconds, secondsElapsed });
      if (!isInView) return;
      stop.station.group.rotation.y =
        STATION_DIRECTION + Math.sin(secondsElapsed * 0.22 + index) * 0.28;
    });
    renderer.render(scene, camera);
  }

  function followPointer({ clientX, clientY, pointerType }: PointerEvent) {
    if (pointerType !== "mouse") return;
    pointer.x = (clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (0.5 - clientY / window.innerHeight) * 2;
  }

  let isPlaying = false;
  const drawStill = () => draw(0, true);
  const loop = createAnimationLoop(
    (frameSeconds) => draw(frameSeconds, false),
    { hasGraphicsCard: !isSimplified },
  );
  const pageObserver = new ResizeObserver(() => {
    measurePage();
    if (!isPlaying) drawStill();
  });
  // The body changes height when text reflows; the canvas when only the window does.
  pageObserver.observe(document.body);
  pageObserver.observe(canvas);
  // Filters hide and show spots, sometimes without changing the height of the page.
  for (const spot of stationSpots) pageObserver.observe(spot);
  const stopWatchingDaylight = watchDaylight(() => {
    if (!isPlaying) drawStill();
  });
  window.addEventListener("pointermove", followPointer, { passive: true });
  canvas.addEventListener("webglcontextlost", onContextLost);
  measurePage();

  return {
    play: () => {
      isPlaying = true;
      loop.play();
    },
    pause: () => {
      isPlaying = false;
      loop.pause();
    },
    drawStill,
    dispose: () => {
      loop.pause();
      pageObserver.disconnect();
      stopWatchingDaylight();
      window.removeEventListener("pointermove", followPointer);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      disposeMeshes(scene);
      removeReflections();
      renderer.dispose();
    },
  };
}
