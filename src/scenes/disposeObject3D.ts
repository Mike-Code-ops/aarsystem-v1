import { Light, Mesh, Texture, type Material, type Object3D } from 'three';

/** Frees the GPU memory held by every mesh, material, texture and light under root. */
export function disposeObject3D(root: Object3D): void {
  root.traverse((object) => {
    if (object instanceof Mesh) {
      object.geometry.dispose();
      const materials: Material[] = Array.isArray(object.material)
        ? object.material
        : [object.material];
      materials.forEach(disposeMaterial);
    } else if (object instanceof Light) {
      object.dispose();
    }
  });
}

function disposeMaterial(material: Material): void {
  for (const value of Object.values(material)) {
    if (value instanceof Texture) {
      value.dispose();
    }
  }
  material.dispose();
}
