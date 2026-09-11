import * as THREE from 'three';
import { Object3dPool } from '@/utils/object3dPool';
import { playSfx } from '@/audio/audioManager';
import { disposeObject } from '@/utils/disposeObject';
import { canvasTicker, type TickerData } from '@/ticker/ticker';
import { materialManager } from '@/utils/materialManager';

const DEFAULT_POOL_SIZE = 3;

const COLOR_ORB_CORE = 0xffffff;
const COLOR_RING_OUTER = 0x44aaff;
const COLOR_RING_INNER = 0xaaffee;
const COLOR_BURST = 0x88ddff;

const CORE_OPACITY = 0.95;
const BURST_OPACITY = 0.65;

const EXPLOSION_DURATION = 0.35;

const RING_SPECS = [
  {
    color: COLOR_RING_INNER,
    startOpacity: 0.9,
    endScale: 2.4,
    radius: 0.55,
    rotationX: Math.PI * 0.2,
    rotationY: 0,
  },
  {
    color: COLOR_RING_OUTER,
    startOpacity: 0.7,
    endScale: 3.2,
    radius: 0.7,
    rotationX: Math.PI * 0.55,
    rotationY: Math.PI * 0.35,
  },
] as const;

export type ThunderBoltExplosionProps = {
  addToScene: (obj: THREE.Object3D) => void;
  removeFromScene: (obj: THREE.Object3D) => void;
};

type BoltExplosion = {
  id: number;
  generation: number;
  group: THREE.Group;
  elapsed: number;
  core: THREE.Mesh;
  rings: {
    mesh: THREE.Mesh;
    material: THREE.MeshBasicMaterial;
    startOpacity: number;
    endScale: number;
  }[];
  burst: THREE.Mesh;
  t: number;
  ringT: number;
};

export class ThunderBoltExplosion extends Object3dPool<BoltExplosion> {
  private addToScene: (obj: THREE.Object3D) => void;
  private removeFromScene: (obj: THREE.Object3D) => void;
  private static id = 0;
  private cleanupAnimation: (() => void) | null = null;

  constructor(props: ThunderBoltExplosionProps) {
    super(DEFAULT_POOL_SIZE);
    this.initPool();
    this.addToScene = props.addToScene;
    this.removeFromScene = props.removeFromScene;
    this.cleanupAnimation = canvasTicker.add(data => this.animation(data));
  }

  public explodeAt(position: THREE.Vector3) {
    const explosion = this.getFromPool();
    explosion.group.position.copy(position);
    explosion.elapsed = 0;
    this.addToScene(explosion.group);
    playSfx('playerAttackHit', explosion.group);
  }

  public destroy(): void {
    if (this.cleanupAnimation) {
      this.cleanupAnimation();
      this.cleanupAnimation = null;
    }
    super.destroy();
  }

  protected createObject(): BoltExplosion {
    const group = new THREE.Group();
    group.renderOrder = 10;

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 12, 10),
      materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
        color: COLOR_ORB_CORE,
        opacity: CORE_OPACITY,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    );
    core.scale.setScalar(0.35);
    group.add(core);

    const rings = RING_SPECS.map(spec => {
      const material = materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
        color: spec.color,
        opacity: spec.startOpacity,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(spec.radius * 0.7, spec.radius, 32),
        material,
      );
      mesh.scale.setScalar(0.2);
      mesh.rotation.x = spec.rotationX;
      mesh.rotation.y = spec.rotationY;
      group.add(mesh);
      return { mesh, material, startOpacity: spec.startOpacity, endScale: spec.endScale };
    });

    const burst = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 10, 8),
      materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
        color: COLOR_BURST,
        opacity: BURST_OPACITY,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    );
    burst.scale.setScalar(0.25);
    group.add(burst);

    const effects = {
      id: ThunderBoltExplosion.id++,
      generation: 0,
      group,
      elapsed: 0,
      core,
      rings,
      burst,
      t: 0,
      ringT: 0,
    };

    core.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = CORE_OPACITY * (1 - effects.t);
    };

    burst.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = BURST_OPACITY * (1 - effects.t);
    };

    rings.forEach(ring => {
      ring.mesh.onBeforeRender = (
        _renderer,
        _scene,
        _camera,
        _geometry,
        material: THREE.MeshBasicMaterial,
      ) => {
        material.opacity = ring.startOpacity * (1 - effects.ringT);
      };
    });

    return effects;
  }

  protected updateObject(): void {}

  protected updateObjectRender(): void {}

  protected disposeObject(explosion: BoltExplosion): void {
    disposeObject(explosion.group);
  }

  private resetExplosion(explosion: BoltExplosion): void {
    this.removeFromScene(explosion.group);
    explosion.elapsed = 0;
    explosion.t = 0;
    explosion.ringT = 0;
  }

  private animation(tickerData: TickerData): void {
    this.iterateActive(explosion => {
      if (explosion.elapsed >= EXPLOSION_DURATION) {
        this.resetExplosion(explosion);
        this.returnToPool(explosion);
        return;
      }
      explosion.elapsed += tickerData.delta;
      explosion.t = Math.min(explosion.elapsed / EXPLOSION_DURATION, 1);
      explosion.ringT = Math.min(explosion.t * 1.2, 1);
      const easeOut = 1 - (1 - explosion.t) * (1 - explosion.t);
      explosion.core.scale.setScalar(0.35 + 0.9 * easeOut);
      explosion.burst.scale.setScalar(0.25 + 1.8 * easeOut);
      for (const ring of explosion.rings) {
        ring.mesh.scale.setScalar(0.2 + (ring.endScale - 0.2) * explosion.ringT);
      }
    });
  }
}
