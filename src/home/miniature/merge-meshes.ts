import {
  type BufferGeometry,
  type Group,
  type Material,
  Matrix4,
  Mesh,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Joins the meshes of a group that share a material into one, so the group is drawn in a few
 * steps instead of dozens. Only for groups whose parts never move against each other; meshes
 * inside `movingParts` are left alone.
 */
export function mergeMeshes(group: Group, movingParts: Mesh[] = []): Group {
  group.updateMatrixWorld(true);
  const toGroup = new Matrix4().copy(group.matrixWorld).invert();
  const geometriesByMaterial = new Map<Material, BufferGeometry[]>();
  const mergedMeshes: Mesh[] = [];

  group.traverse((object) => {
    if (!(object instanceof Mesh) || movingParts.includes(object)) return;
    const geometry = object.geometry.index
      ? object.geometry.toNonIndexed()
      : object.geometry.clone();
    geometry.applyMatrix4(
      new Matrix4().multiplyMatrices(toGroup, object.matrixWorld),
    );
    const sameMaterial = geometriesByMaterial.get(object.material) ?? [];
    geometriesByMaterial.set(object.material, [...sameMaterial, geometry]);
    mergedMeshes.push(object);
  });

  for (const mesh of mergedMeshes) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  for (const [material, geometries] of geometriesByMaterial) {
    const merged = new Mesh(mergeGeometries(geometries), material);
    merged.castShadow = true;
    merged.receiveShadow = true;
    group.add(merged);
  }
  return group;
}
