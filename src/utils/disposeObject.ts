import * as THREE from 'three';

export function disposeObject(obj: THREE.Object3D, includingMaterials: boolean = true) {
  obj.traverse(child => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Sprite) {
      disposeRenderable(child, includingMaterials);
    }
  });
  obj.parent?.remove(obj);
  obj.clear();
}

function disposeRenderable(obj: THREE.Mesh | THREE.Sprite, includingMaterials: boolean = true) {
  if (obj instanceof THREE.Mesh) {
    obj.geometry?.dispose();
  }
  if (includingMaterials) {
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      for (const key in mat) {
        try {
          const value = mat[key as keyof THREE.Material];
          if (value instanceof THREE.Texture) {
            value.dispose();
          }
        } catch {
          // ignore
        }
      }
      mat.dispose();
    }
  }
}
