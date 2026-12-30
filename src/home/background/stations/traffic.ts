import {
  BoxGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
} from "three";

import { mergeMeshes } from "../../scene-kit/merge-meshes";
import {
  ball,
  cylinder,
  glowing,
  metal,
  roundedBox,
  showAtSize,
} from "../../scene-kit/mesh-builders";
import {
  createPlatform,
  hologramBox,
  type Station,
  STATION_COLORS,
} from "./station";

const SECONDS_PER_GREEN = 4;
const STOP_LINE = -0.3;
const ROAD_END = 0.92;
const LANE = 0.085;
const CAR_SIZE = 1.25;
const BUILDINGS = [
  { x: -0.48, z: -0.48, height: 0.55 },
  { x: 0.48, z: -0.48, height: 0.38 },
  { x: 0.48, z: 0.5, height: 0.16 },
  { x: -0.5, z: 0.5, height: 0.12 },
];

function flatBox(
  [width, height, depth]: [number, number, number],
  [x, y, z]: [number, number, number],
  material: MeshStandardMaterial | MeshBasicMaterial,
): Mesh {
  const box = new Mesh(new BoxGeometry(width, height, depth), material);
  box.position.set(x, y, z);
  return box;
}

function createRoads(): Group {
  const roads = new Group();
  const tarmac = new MeshStandardMaterial({ color: "#1a2040", roughness: 0.9 });
  const paint = new MeshBasicMaterial({ color: STATION_COLORS.line });
  roads.add(
    flatBox([1.7, 0.012, 0.34], [0, 0.008, 0], tarmac),
    flatBox([0.34, 0.012, 1.7], [0, 0.009, 0], tarmac),
  );
  for (const along of [-0.72, -0.48, -0.24, 0.24, 0.48, 0.72]) {
    roads.add(
      flatBox([0.1, 0.004, 0.012], [along, 0.017, 0], paint),
      flatBox([0.012, 0.004, 0.1], [0, 0.017, along], paint),
    );
  }
  return mergeMeshes(roads);
}

function createCar(color: string): Group {
  const car = new Group();
  car.add(
    roundedBox([0.17, 0.045, 0.085], 0.018, metal(color, 0.3), [0, 0.045, 0]),
    roundedBox(
      [0.09, 0.04, 0.07],
      0.016,
      metal(STATION_COLORS.joint, 0.2),
      [-0.005, 0.08, 0],
    ),
    roundedBox(
      [0.008, 0.014, 0.06],
      0.003,
      glowing("#cfe9ff", 1),
      [0.086, 0.05, 0],
    ),
  );
  return mergeMeshes(car);
}

function createSignal(x: number, z: number) {
  const light = glowing(STATION_COLORS.go, 1);
  const signal = new Group();
  signal.add(
    cylinder(0.01, 0.34, metal(STATION_COLORS.dark), [x, 0.17, z]),
    ball([0.03, 0.03, 0.03], light, [x, 0.36, z]),
  );
  return { signal, light };
}

/** Drives up to the line, waits for green, then crosses and leaves. */
function placeOnRoad(secondsInCycle: number): number {
  const arriving = MathUtils.smoothstep(secondsInCycle, 0, 1.2);
  const leaving = MathUtils.smoothstep(
    secondsInCycle,
    SECONDS_PER_GREEN,
    SECONDS_PER_GREEN + 2.6,
  );
  return (
    MathUtils.lerp(-ROAD_END, STOP_LINE, arriving) +
    leaving * (ROAD_END - STOP_LINE)
  );
}

/** A junction whose signals let one road go, then the other. */
export function createTraffic(): Station {
  const group = createPlatform();
  for (const { x, z, height } of BUILDINGS) {
    const building = hologramBox([0.3, height, 0.3], 0.14);
    building.position.set(x, height / 2, z);
    group.add(building);
  }
  const eastWest = createSignal(0.24, 0.24);
  const northSouth = createSignal(-0.24, -0.24);
  const { body, warm, accent } = STATION_COLORS;
  const cars = [
    { car: createCar(body), isEastWest: true, direction: 1 },
    { car: createCar(warm), isEastWest: true, direction: -1 },
    { car: createCar(accent), isEastWest: false, direction: 1 },
    { car: createCar(body), isEastWest: false, direction: -1 },
  ];
  group.add(
    createRoads(),
    eastWest.signal,
    northSouth.signal,
    ...cars.map(({ car }) => car),
  );
  for (const { car, isEastWest, direction } of cars) {
    const alongRoad = direction > 0 ? 0 : Math.PI;
    car.rotation.y = isEastWest ? alongRoad : alongRoad - Math.PI / 2;
  }

  return {
    group,
    height: 0.8,
    update: (seconds) => {
      const cycle = seconds % (SECONDS_PER_GREEN * 2);
      const isEastWestGreen = cycle >= SECONDS_PER_GREEN;
      const { go } = STATION_COLORS;
      eastWest.light.emissive.set(isEastWestGreen ? go : warm);
      northSouth.light.emissive.set(isEastWestGreen ? warm : go);

      for (const { car, isEastWest, direction } of cars) {
        const place = placeOnRoad(
          isEastWest
            ? cycle
            : (cycle + SECONDS_PER_GREEN) % (SECONDS_PER_GREEN * 2),
        );
        const fromEnd = ROAD_END - Math.abs(place);
        showAtSize(car, CAR_SIZE * MathUtils.smoothstep(fromEnd, 0, 0.12));
        if (isEastWest) {
          car.position.set(place * direction, 0, LANE * direction);
        } else {
          car.position.set(-LANE * direction, 0, place * direction);
        }
      }
    },
  };
}
