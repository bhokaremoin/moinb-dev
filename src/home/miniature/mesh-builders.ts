import {
  CapsuleGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type Position = [x: number, y: number, z: number];

const UP = new Vector3(0, 1, 0);

export function matte(color: string, roughness = 0.75): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness });
}

export function metal(color: string, roughness = 0.38): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness, metalness: 0.65 });
}

export function glowing(
  color: string,
  intensity: number,
): MeshStandardMaterial {
  return new MeshStandardMaterial({
    // Black, so lights in the scene can't wash the glow out to white.
    color: "#000000",
    emissive: color,
    emissiveIntensity: intensity,
  });
}

function castingShadow<T extends Mesh>(mesh: T, position: Position): T {
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function roundedBox(
  size: Position,
  cornerRadius: number,
  material: MeshStandardMaterial,
  position: Position,
): Mesh {
  const geometry = new RoundedBoxGeometry(...size, 4, cornerRadius);
  return castingShadow(new Mesh(geometry, material), position);
}

export function ball(
  radii: Position,
  material: MeshStandardMaterial,
  position: Position,
): Mesh {
  const mesh = new Mesh(new SphereGeometry(1, 32, 24), material);
  mesh.scale.set(...radii);
  return castingShadow(mesh, position);
}

export function cylinder(
  radius: number,
  height: number,
  material: MeshStandardMaterial,
  position: Position,
): Mesh {
  const geometry = new CylinderGeometry(radius, radius, height, 48);
  return castingShadow(new Mesh(geometry, material), position);
}

/** A round-ended limb of fixed length, placed each frame with `stretchBetween`. */
export function limb(
  length: number,
  radius: number,
  material: MeshStandardMaterial,
): Mesh {
  return castingShadow(
    new Mesh(new CapsuleGeometry(radius, length, 8, 20), material),
    [0, 0, 0],
  );
}

export function stretchBetween(mesh: Mesh, from: Vector3, to: Vector3): void {
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  const direction = to.clone().sub(from).normalize();
  mesh.quaternion.copy(new Quaternion().setFromUnitVectors(UP, direction));
}
