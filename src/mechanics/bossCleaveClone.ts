import * as THREE from 'three';
import { CloneData, getClonePos } from './positions';
import { createBossCloneMesh } from './bossCloneMesh';
import { CLONE_SPAWN_DURATION, CLEAVE_DURATION } from './timing';

export class BossCleaveClone {
  private bossClone: THREE.Group;
  private spawnStartTime: number;
  private spawnTargetPos: THREE.Vector3;
  private spawnStartRotation: number;
  private onSpawnComplete?: () => void;
  private rushStartTime: number;
  private rushTargetPos: THREE.Vector3;
  private onRushComplete?: () => void;
  private materials: THREE.Material[] = [];
  private geometries: THREE.BufferGeometry[] = [];

  constructor(cloneData: CloneData) {
    this.spawnStartTime = 0;
    this.spawnTargetPos = getClonePos(cloneData.cardinal);
    this.spawnStartRotation = 0;
    this.rushStartTime = 0;
    this.rushTargetPos = new THREE.Vector3(-this.spawnTargetPos.x, 0, -this.spawnTargetPos.z);

    this.bossClone = createBossCloneMesh(cloneData.swordSide);
    this.bossClone.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        mat.transparent = true;
        mat.depthWrite = false;
        this.materials.push(mat);
      }
      this.geometries.push(mesh.geometry);
    });
  }

  getMesh() {
    return this.bossClone;
  }

  spawn(now: number, onComplete?: () => void) {
    this.spawnStartTime = now;
    this.bossClone.position.set(0, 0, 0);
    this.bossClone.lookAt(this.spawnTargetPos.x, 0, this.spawnTargetPos.z);
    this.spawnStartRotation = this.bossClone.rotation.y;
    this.onSpawnComplete = onComplete;
  }

  rush(now: number, onComplete?: () => void) {
    this.rushStartTime = now;
    this.onRushComplete = onComplete;
    this.bossClone.position.set(this.spawnTargetPos.x, 0, this.spawnTargetPos.z);
    this.bossClone.lookAt(0, 0, 0);
  }

  update(now: number) {
    if (this.spawnStartTime) {
      this.updateSpawn(now);
    }
    if (this.rushStartTime) {
      this.updateRush(now);
    }
  }

  dispose() {
    for (const mat of this.materials) {
      mat.dispose();
    }
    for (const geom of this.geometries) {
      geom.dispose();
    }
    this.bossClone.clear();
    this.bossClone.parent?.remove(this.bossClone);
  }

  private updateSpawn(now: number) {
    const t = Math.min((now - this.spawnStartTime) / CLONE_SPAWN_DURATION, 1);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    this.bossClone.position.x = this.spawnTargetPos.x * eased;
    this.bossClone.position.z = this.spawnTargetPos.z * eased;
    this.bossClone.rotation.y = this.spawnStartRotation + Math.PI * eased;
    if (t >= 1) {
      this.spawnStartTime = 0;
      this.onSpawnComplete?.();
    }
  }

  private updateRush(now: number) {
    const elapsed = now - this.rushStartTime;
    const t = Math.min(elapsed / CLEAVE_DURATION, 1);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    this.bossClone.position.x = this.spawnTargetPos.x + (this.rushTargetPos.x - this.spawnTargetPos.x) * eased;
    this.bossClone.position.z = this.spawnTargetPos.z + (this.rushTargetPos.z - this.spawnTargetPos.z) * eased;

    const opacity = 1 - t;
    for (const mat of this.materials) {
      mat.opacity = opacity;
      mat.needsUpdate = true;
    }

    if (t >= 1) {
      this.rushStartTime = 0;
      this.onRushComplete?.();
    }
  }
};
