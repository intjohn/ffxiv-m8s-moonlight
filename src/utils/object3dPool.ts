export interface Object3dPoolEntry {
  id: number;
  generation: number;
}

export abstract class Object3dPool<T extends Object3dPoolEntry> {
  private pool: T[] = [];
  private activeList: Set<T> = new Set();
  private dirty: boolean;

  protected poolSize: number;

  constructor(poolSize: number) {
    this.poolSize = poolSize;
    this.dirty = false;
  }

  protected abstract createObject(): T;

  protected abstract updateObject(
    obj: T,
    delta: number,
  ): void;

  protected abstract updateObjectRender(obj: T, alpha: number): void;

  protected abstract disposeObject(obj: T): void;

  protected initPool(): void {
    for (let i = 0; i < this.poolSize; i++) {
      this.pool.push(this.createObject());
    }
  }

  protected getFromPool(): T {
    this.dirty = true;
    const obj = this.pool.pop() ?? this.createObject();
    this.activeList.add(obj);
    return obj;
  }

  protected returnToPool(obj: T): void {
    if (this.activeList.has(obj)) {
      this.activeList.delete(obj);
      this.pool.push(obj);
      obj.generation++;
    }
  }

  protected isActive(obj: T): boolean {
    return this.activeList.has(obj);
  }

  protected findActive(id: number, generation: number): T | null {
    for (const obj of this.activeList) {
      if (obj.id === id && obj.generation === generation) {
        return obj;
      }
    }
    return null;
  }

  protected iterateActive(callback: (obj: T) => void): void {
    for (const obj of this.activeList) {
      callback(obj);
    }
  }

  public update(delta: number): void {
    for (const obj of this.activeList) {
      this.updateObject(obj, delta);
    }
  }

  public updateRender(alpha: number): void {
    for (const obj of this.activeList) {
      this.updateObjectRender(obj, alpha);
    }
  }

  public reset(): void {
    if (!this.dirty) return;
    this.destroy();
    this.initPool();
    this.dirty = false;
  }

  public destroy(): void {
    for (const obj of this.activeList) {
      this.disposeObject(obj);
    }
    for (const obj of this.pool) {
      this.disposeObject(obj);
    }
    this.activeList.clear();
    this.pool = [];
  }
}
