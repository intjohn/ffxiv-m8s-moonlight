import * as THREE from 'three';

export function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as any).isMesh) {
      disposeMesh(child as THREE.Mesh);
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
        if (value && (value as any).isTexture) {
          (value as THREE.Texture).dispose();
        }
      } catch (e) {
        // ignore
      }
    }
    mat.dispose();
  }
}
