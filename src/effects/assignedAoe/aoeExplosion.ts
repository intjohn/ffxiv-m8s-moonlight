import * as THREE from "three";
import { Object3dPool } from "@/utils/object3dPool";
import { disposeObject } from "@/utils/disposeObject";
import type { EffectCarrier } from "@/types/effectCarrier";
import { materialManager } from "@/utils/materialManager";

const DEFAULT_POOL_SIZE = 4;

const EXPLOSION_SEGMENTS = 32;

const EXPLOSION_OPACITY_BASIS = 0.6;

const EXPLOSTION_SCALE_BASIS = 1;
const EXPLOSTION_SCALE_AMPLITUDE = 0.08;

const EXPLOSION_DURATION = 0.35;

export type AoeExplosionProps = {
  radius: number;
  color: number;
}

type Explosion = {
  id: number;
  generation: number;
  mesh: THREE.Mesh;
  elapsed: number;
  prevElapsed: number;
  target: EffectCarrier | null;
}

export class AoeExplosion extends Object3dPool<Explosion> {
  private static id = 0;
  private radius: number;
  private color: number;
  private explosionMaterial: THREE.MeshBasicMaterial | null = null;

  constructor(props: AoeExplosionProps) {
    super(DEFAULT_POOL_SIZE);
    this.radius = props.radius;
    this.color = props.color;
    this.initPool();
  }

  public explodeAt(target: EffectCarrier): void {
    const explosion = this.getFromPool();
    explosion.target = target;
    explosion.elapsed = 0;
    explosion.prevElapsed = 0;
    target.addGroundEffect(explosion.mesh);
  }

  public destroy(): void {
    this.explosionMaterial?.dispose();
    super.destroy();
  }

  protected createObject(): Explosion {
    if (!this.explosionMaterial) {
      this.explosionMaterial = materialManager.getSharedMaterial(
        THREE.MeshBasicMaterial,
        {
          opacity: EXPLOSION_OPACITY_BASIS,
          color: this.color,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }
      );
    }
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(this.radius, EXPLOSION_SEGMENTS), this.explosionMaterial);
    mesh.userData.elapsed = 0;
    mesh.onBeforeRender = (
      _renderer: THREE.WebGLRenderer,
      _scene: THREE.Scene,
      _camera: THREE.Camera,
      _geometry: THREE.BufferGeometry,
      material: THREE.Material,
    ) => {
      const t = Math.min(mesh.userData.elapsed / EXPLOSION_DURATION, 1);
      material.opacity = EXPLOSION_OPACITY_BASIS * (1 - t);
    };
    mesh.rotation.x = -Math.PI / 2; // turn the front side up
    return {
      id: AoeExplosion.id++,
      generation: 0,
      mesh,
      elapsed: 0,
      prevElapsed: 0,
      target: null,
    };
  }

  protected updateObject(explosion: Explosion, delta: number) {
    explosion.prevElapsed = explosion.elapsed;
    if (explosion.prevElapsed >= EXPLOSION_DURATION) {
      this.resetExplosion(explosion);
      this.returnToPool(explosion);
      return;
    }
    explosion.elapsed += delta;
  }
  
  protected updateObjectRender(explosion: Explosion, alpha: number) {
    const elapsed = explosion.elapsed * alpha + explosion.prevElapsed * (1 - alpha);
    const t = Math.min(elapsed / EXPLOSION_DURATION, 1);
    const scale = EXPLOSTION_SCALE_BASIS + EXPLOSTION_SCALE_AMPLITUDE * t;
    explosion.mesh.scale.set(scale, scale, scale);
    explosion.mesh.userData.elapsed = elapsed;
  }

  private resetExplosion(explosion: Explosion) {
    explosion.elapsed = 0;
    explosion.prevElapsed = 0;
    explosion.mesh.userData.elapsed = 0;
    if (explosion.target) {
      explosion.target.removeGroundEffect(explosion.mesh);
      explosion.target = null;
    }
  }

  protected disposeObject(explosion: Explosion): void {
    disposeObject(explosion.mesh);
  }
}