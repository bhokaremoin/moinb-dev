import {
  InstancedMesh,
  LineSegments,
  type Material,
  Mesh,
  PMREMGenerator,
  Points,
  type Scene,
  type WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Metal looks black without surroundings to reflect. Returns how to free them again. */
export function addReflections(
  scene: Scene,
  renderer: WebGLRenderer,
): () => void {
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const reflections = generator.fromScene(room);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.4;
  room.dispose();
  generator.dispose();
  return () => reflections.dispose();
}

export function disposeMeshes(scene: Scene): void {
  scene.traverse((object) => {
    if (object instanceof InstancedMesh) object.dispose();
    const isDrawn =
      object instanceof Mesh ||
      object instanceof LineSegments ||
      object instanceof Points;
    if (!isDrawn) return;
    object.geometry.dispose();
    (object.material as Material).dispose();
  });
}
