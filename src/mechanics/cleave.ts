import * as THREE from 'three';
import {
  FIELD_RADIUS,
} from '../constants.ts';
import type { CloneData } from './positions.ts';
import { getDamagedHalfNormal } from './positions.ts';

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

export function getCleaveDamagedNormal(clone: CloneData): THREE.Vector3 {
  return getDamagedHalfNormal(clone);
}
