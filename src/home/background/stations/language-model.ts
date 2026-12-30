import {
  BufferGeometry,
  Group,
  InstancedMesh,
  LineSegments,
  Matrix4,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from "three";

import { mergeMeshes } from "../../scene-kit/merge-meshes";
import { ball, glowing } from "../../scene-kit/mesh-builders";
import {
  createPlatform,
  hologramLines,
  type Station,
  STATION_COLORS,
} from "./station";

const NODES_PER_LAYER = [4, 6, 6, 3];
const LAYER_GAP = 0.42;
const MIDDLE = 0.68;
const SIGNALS = 26;

function createLayers(): Vector3[][] {
  return NODES_PER_LAYER.map((nodeCount, layer) => {
    const radius = nodeCount > 4 ? 0.42 : 0.26;
    return Array.from({ length: nodeCount }, (_, index) => {
      const angle = (index / nodeCount) * Math.PI * 2;
      return new Vector3(
        (layer - (NODES_PER_LAYER.length - 1) / 2) * LAYER_GAP,
        MIDDLE + Math.sin(angle) * radius,
        Math.cos(angle) * radius,
      );
    });
  });
}

/** The layers of a language model, with signals running through them. */
export function createLanguageModel(): Station {
  const group = createPlatform();
  const layers = createLayers();
  const network = new Group();
  const nodeLights = [STATION_COLORS.light, STATION_COLORS.line].map((color) =>
    glowing(color, 1),
  );
  const nodes = new Group();
  layers.flat().forEach(({ x, y, z }, index) => {
    const material = nodeLights[index % 3 === 0 ? 0 : 1];
    nodes.add(ball([0.045, 0.045, 0.045], material, [x, y, z]));
  });
  const connections = layers
    .slice(1)
    .flatMap((layer, index) =>
      layer.flatMap((node) =>
        layers[index].flatMap((previous) => [previous, node]),
      ),
    );
  const signals = new InstancedMesh(
    new SphereGeometry(0.018, 8, 6),
    new MeshBasicMaterial({ color: "#e8f4ff" }),
    SIGNALS,
  );
  signals.frustumCulled = false;
  network.add(
    mergeMeshes(nodes),
    new LineSegments(
      new BufferGeometry().setFromPoints(connections),
      hologramLines(0.28),
    ),
    signals,
  );
  group.add(network);

  const place = new Vector3();
  const matrix = new Matrix4();
  return {
    group,
    height: 1.2,
    update: (seconds) => {
      network.rotation.y = Math.sin(seconds * 0.25) * 0.5;
      for (let signal = 0; signal < SIGNALS; signal++) {
        const travelled =
          ((seconds * 0.35 + signal / SIGNALS) % 1) * (layers.length - 1);
        const layer = Math.floor(travelled);
        const nodeOn = (index: number) =>
          layers[index][(signal * 7 + index * 3) % layers[index].length];
        place.lerpVectors(nodeOn(layer), nodeOn(layer + 1), travelled - layer);
        signals.setMatrixAt(signal, matrix.setPosition(place));
      }
      signals.instanceMatrix.needsUpdate = true;
    },
  };
}
