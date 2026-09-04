import * as THREE from 'three';
import { disposeObject } from './disposeObject';

export abstract class Object3dPool {
  private pool: THREE.Object3D[] = [];
  private activeList: THREE.Object3D[] = [];
  private returnQueue: THREE.Object3D[] = [];

  constructor(poolSize: number) {
    for (let i = 0; i < poolSize; i++) {
      this.pool.push(this.createObject());
    }
  }

  protected abstract createObject(): THREE.Object3D;

  protected abstract updateObject(
    obj: THREE.Object3D,
    delta: number,
    returnToPool: () => void,
  ): void;

  protected abstract updateObjectRender(obj: THREE.Object3D, now: number, alpha: number): void;

  protected getFromPool(): THREE.Object3D {
    const obj = this.pool.pop();
    if (!obj) {
      return this.createObject();
    }
    this.activeList.push(obj);
    return obj;
  }

  public update(delta: number): void {
    for (const obj of this.activeList) {
      this.updateObject(obj, delta, () => this.returnQueue.push(obj));
    }
    if (this.returnQueue.length > 0) {
      for (let i = this.activeList.length - 1; i >= 0; i--) {
        if (this.returnQueue.includes(this.activeList[i])) {
          this.pool.push(this.activeList.splice(i, 1)[0]);
        }
      }
      this.returnQueue = [];
    }
  }

  public updateRender(alpha: number, now: number): void {
    for (const obj of this.activeList) {
      this.updateObjectRender(obj, now, alpha);
    }
  }

  public destroy(): void {
    for (const obj of this.activeList) {
      disposeObject(obj);
    }
    for (const obj of this.pool) {
      disposeObject(obj);
    }
    this.activeList = [];
    this.returnQueue = [];
    this.pool = [];
  }
}
