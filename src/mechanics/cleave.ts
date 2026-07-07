import * as THREE from 'three';
import {
  CARDINAL_POSITIONS,
  FIELD_RADIUS,
  type Cardinal,
  type SwordSide,
} from '../constants.ts';
import type { CloneData } from './positions.ts';
import { getDamagedHalfNormal } from './positions.ts';

export function createBossCloneMesh(swordSide: SwordSide): THREE.Group {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 1.5, 8),
    new THREE.MeshLambertMaterial({ color: 0x333366 })
  );
  body.position.y = 1.5;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 8, 6),
    new THREE.MeshLambertMaterial({ color: 0x444477 })
  );
  head.position.y = 2.5;
  group.add(head);

  const swordOffset = swordSide === 'left' ? -0.8 : 0.8;
  const sword = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.15, 2.5),
    new THREE.MeshLambertMaterial({ color: 0x88ccff, emissive: 0x4488ff, emissiveIntensity: 0.5 })
  );
  sword.position.set(swordOffset, 1.5, 1);
  sword.rotation.x = -Math.PI / 6;
  group.add(sword);

  return group;
}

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
  mesh.rotation.z = angle + Math.PI / 2;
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

  const startTime = performance.now();

  function step() {
    const elapsed = performance.now() - startTime;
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

export function getCleaveDamagedNormal(clone: CloneData): THREE.Vector3 {
  return getDamagedHalfNormal(clone);
}
