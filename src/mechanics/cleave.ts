import * as THREE from 'three';
import {
  CARDINAL_POSITIONS,
  FIELD_RADIUS,
  type Cardinal,
} from '../constants.ts';
import type { CloneData } from './positions.ts';
import { getDamagedHalfNormal } from './positions.ts';
import { gTimer } from '../events/eventTimer.ts';

export { createBossCloneMesh, BOSS_CLONE_MESH_SCALE } from './bossCloneMesh.ts';

export function createCleaveOverlay(
  damagedNormal: THREE.Vector3,
  scene: THREE.Scene
): THREE.Mesh {
  const geometry = new THREE.CircleGeometry(FIELD_RADIUS, 32, 0, Math.PI);
  const material = new THREE.MeshBasicMaterial({
    color: 0xff6600,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;

  const angle = Math.atan2(damagedNormal.x, damagedNormal.z);
  mesh.rotation.z = angle + Math.PI;
  mesh.position.y = 0.05;
  scene.add(mesh);
  return mesh;
}

export function animateCloneRush(
  cloneGroup: THREE.Group,
  cardinal: Cardinal,
  duration: number,
  onComplete: () => void
): void {
  const start = CARDINAL_POSITIONS[cardinal];
  const end = { x: -start.x, z: -start.z };

  cloneGroup.position.set(start.x, 0, start.z);
  cloneGroup.lookAt(0, 0, 0);

  const startTime = gTimer.getElapsed();

  function step() {
    const elapsed = gTimer.getElapsed() - startTime;
    const t = Math.min(elapsed / duration, 1);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    cloneGroup.position.x = start.x + (end.x - start.x) * eased;
    cloneGroup.position.z = start.z + (end.z - start.z) * eased;

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      onComplete();
    }
  }
  requestAnimationFrame(step);
}

export function fadeOutCloneMesh(
  cloneGroup: THREE.Group,
  duration: number,
  onComplete?: () => void
): void {
  const materials: THREE.Material[] = [];
  cloneGroup.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      mat.transparent = true;
      mat.depthWrite = false;
      materials.push(mat);
    }
  });

  const startTime = gTimer.getElapsed();

  function step() {
    const t = Math.min((gTimer.getElapsed() - startTime) / duration, 1);
    const opacity = 1 - t;
    for (const mat of materials) {
      mat.opacity = opacity;
    }

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      cloneGroup.parent?.remove(cloneGroup);
      onComplete?.();
    }
  }
  requestAnimationFrame(step);
}

export function getCleaveDamagedNormal(clone: CloneData): THREE.Vector3 {
  return getDamagedHalfNormal(clone);
}
