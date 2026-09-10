import * as THREE from 'three';

class MaterialManager {
  private materialCache: Map<string, THREE.Material> = new Map();

  getSharedMaterial<M extends THREE.Material, P>(
    materialType: new (parameters?: P) => M,
    config: NoInfer<P>,
  ): M {
    const key = `${materialType.name}_${JSON.stringify(config)}`;
    let material = this.materialCache.get(key);
    if (!material) {
      material = new materialType(config);
      this.materialCache.set(key, material);
    }
    return material as M;
  }

  public dispose() {
    for (const material of this.materialCache.values()) {
      material.dispose();
    }
    this.materialCache.clear();
  }
}

export const materialManager = new MaterialManager();
