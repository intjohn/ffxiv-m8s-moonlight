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

export function isMacOS(): boolean {
  // 1. Check the modern userAgentData API
  if ((navigator as any).userAgentData && (navigator as any).userAgentData.platform) {
    const platform = (navigator as any).userAgentData.platform.toLowerCase();
    if (platform.includes("mac")) return true;
    return false;
  }

  // 2. Fallback to parsing the userAgent string
  const userAgent = navigator.userAgent.toLowerCase();
  if (userAgent.includes("macintosh") || userAgent.includes("mac os")) return true;
  return false;
}

export function removeFromArray<T>(arr: T[], target: T, isEqual: (a: T, b: T) => boolean = (a, b) => a === b): T[] {
  const filtered = arr.filter(item => !isEqual(item, target));
  return filtered.length === arr.length ? arr : filtered;
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
