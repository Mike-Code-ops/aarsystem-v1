import { Color, type InstancedMesh, Matrix4, Vector3 } from 'three';
import type { GroundPoint } from './layout';

/**
 * Takes out the copies of an instanced mesh that stand where `remove` says (it also gets the
 * size of each copy). Done after placing them, so the rest of the scenery keeps exactly the
 * places it had.
 */
export function removeCopies(
  mesh: InstancedMesh,
  remove: (point: GroundPoint, scale: number) => boolean,
): InstancedMesh {
  const matrix = new Matrix4();
  const color = new Color();
  const position = new Vector3();
  const scale = new Vector3();
  let kept = 0;
  for (let index = 0; index < mesh.count; index++) {
    mesh.getMatrixAt(index, matrix);
    position.setFromMatrixPosition(matrix);
    scale.setFromMatrixScale(matrix);
    if (remove({ x: position.x, z: position.z }, scale.x)) {
      continue;
    }
    mesh.setMatrixAt(kept, matrix);
    if (mesh.instanceColor) {
      mesh.getColorAt(index, color);
      mesh.setColorAt(kept, color);
    }
    kept++;
  }
  mesh.count = kept;
  mesh.computeBoundingSphere();
  return mesh;
}
