import * as THREE from 'three';

export function disposeObject(obj: THREE.Object3D) {
  obj.traverse(child => {
    if (child instanceof THREE.Mesh) {
      disposeMesh(child);
    }
  });
  obj.parent?.remove(obj);
  obj.clear();
}

function disposeMesh(mesh: THREE.Mesh) {
  mesh.geometry?.dispose();
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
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
