import * as THREE from 'three';
import { CloneData, getClonePos } from './positions';
import { createBossCloneMesh } from './bossCloneMesh';
import { CLONE_SPAWN_DURATION, CLEAVE_DURATION } from './timing';

type CloneState = 'init' | 'spawn' | 'ready' | 'rush' | 'gone';

export class BossCleaveClone {
  private bossClone: THREE.Group;
  private spawnTargetPos: THREE.Vector3;
  private spawnStartRotation: number;
  private onSpawnComplete?: () => void;
  private spawnElapsedTime = 0;
  private rushTargetPos: THREE.Vector3;
  private onRushComplete?: () => void;
  private rushElapsedTime = 0;
  private materials: THREE.Material[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private x = 0;
  private z = 0;
  private yaw = 0;
  private opacity = 1;
  private prevX = 0;
  private prevZ = 0;
  private prevYaw = 0;
  private prevOpacity = 1;
  private state: CloneState = 'init';
  private spawnRenderDone = true;
  private rushRenderDone = true;

  constructor(cloneData: CloneData) {
    this.spawnTargetPos = getClonePos(cloneData.cardinal);
    this.spawnStartRotation = 0;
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

  spawn(onComplete?: () => void) {
    this.state = 'spawn';
    this.spawnRenderDone = false;
    this.spawnElapsedTime = 0;
    this.bossClone.position.set(0, 0, 0);
    this.bossClone.lookAt(this.spawnTargetPos.x, 0, this.spawnTargetPos.z);
    this.spawnStartRotation = this.bossClone.rotation.y;
    this.onSpawnComplete = onComplete;
    this.x = this.bossClone.position.x;
    this.z = this.bossClone.position.z;
    this.yaw = this.bossClone.rotation.y;
    this.opacity = 1;
    this.prevX = this.bossClone.position.x;
    this.prevZ = this.bossClone.position.z;
    this.prevYaw = this.bossClone.rotation.y;
    this.prevOpacity = 1;
  }

  rush(onComplete?: () => void) {
    this.state = 'rush';
    this.rushRenderDone = false;
    this.rushElapsedTime = 0;
    this.onRushComplete = onComplete;
    this.bossClone.position.set(this.spawnTargetPos.x, 0, this.spawnTargetPos.z);
    this.bossClone.lookAt(0, 0, 0);
  }

  update(dt: number) {
    switch (this.state) {
      case 'spawn':
        this.updateSpawn(dt);
        break;
      case 'rush':
        this.updateRush(dt);
        break;
    }
  }

  updateRender(alpha: number) {
    this.updateSpawnRender(alpha);
    this.updateRushRender(alpha);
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

  private updateSpawn(dt: number) {
    this.spawnElapsedTime += dt;
    const t = Math.min(this.spawnElapsedTime / CLONE_SPAWN_DURATION, 1);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    this.prevX = this.x;
    this.prevZ = this.z;
    this.prevYaw = this.yaw;
    this.x = this.spawnTargetPos.x * eased;
    this.z = this.spawnTargetPos.z * eased;
    this.yaw = this.spawnStartRotation + Math.PI * eased;
    if (t >= 1 && this.spawnRenderDone) {
      this.onSpawnComplete?.();
      this.state = 'ready';
    }
  }

  private updateSpawnRender(alpha: number) {
    if (!this.spawnRenderDone) {
      this.bossClone.position.x = this.prevX + (this.x - this.prevX) * alpha;
      this.bossClone.position.z = this.prevZ + (this.z - this.prevZ) * alpha;
      this.bossClone.rotation.y = this.prevYaw + (this.yaw - this.prevYaw) * alpha;
      if (this.prevX === this.x && this.prevZ === this.z && this.prevYaw === this.yaw) {
        this.spawnRenderDone = true;
      }
    }
  }

  private updateRush(dt: number) {
    this.rushElapsedTime += dt;
    const t = Math.min(this.rushElapsedTime / CLEAVE_DURATION, 1);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    this.prevX = this.x;
    this.prevZ = this.z;
    this.prevOpacity = this.opacity;

    this.x = this.spawnTargetPos.x + (this.rushTargetPos.x - this.spawnTargetPos.x) * eased;
    this.z = this.spawnTargetPos.z + (this.rushTargetPos.z - this.spawnTargetPos.z) * eased;
    this.opacity = 1 - t;

    if (t >= 1 && this.rushRenderDone) {
      this.onRushComplete?.();
      this.state = 'gone';
    }
  }

  private updateRushRender(alpha: number) {
    if (!this.rushRenderDone) {
      this.bossClone.position.x = this.prevX + (this.x - this.prevX) * alpha;
      this.bossClone.position.z = this.prevZ + (this.z - this.prevZ) * alpha;
      const newOpacity = this.prevOpacity + (this.opacity - this.prevOpacity) * alpha;
      for (const mat of this.materials) {
        mat.opacity = newOpacity;
        mat.needsUpdate = true;
      }
      if (this.prevX === this.x && this.prevZ === this.z && this.prevOpacity === this.opacity) {
        this.rushRenderDone = true;
      }
    }
  }
};
