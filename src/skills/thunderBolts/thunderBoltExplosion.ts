import * as THREE from 'three';
import { createGlowMaterial } from '@/utils/createMaterial';
import { Object3dPool } from '@/utils/object3dPool';
import { playSfx } from '@/audio/audioManager';

const DEFAULT_POOL_SIZE = 3;

const COLOR_ORB_CORE = 0xffffff;
const COLOR_RING_OUTER = 0x44aaff;
const COLOR_RING_INNER = 0xaaffee;
const COLOR_BURST = 0x88ddff;

const EXPLOSION_DURATION = 0.35;

export type ThunderBoltExplosionProps = {
  addToScene: (obj: THREE.Object3D) => void;
  removeFromScene: (obj: THREE.Object3D) => void;
};

export class ThunderBoltExplosion extends Object3dPool {
  private addToScene: (obj: THREE.Object3D) => void;
  private removeFromScene: (obj: THREE.Object3D) => void;

  constructor(props: ThunderBoltExplosionProps) {
    super(DEFAULT_POOL_SIZE);
    this.addToScene = props.addToScene;
    this.removeFromScene = props.removeFromScene;
  }

  public explodeAt(position: THREE.Vector3) {
    const explosion = this.getFromPool();
    explosion.position.copy(position);
    explosion.userData.elapsedTime = 0;
    explosion.visible = true;
    this.addToScene(explosion);
    playSfx('playerAttackHit', explosion);
  }

  protected createObject(): THREE.Object3D {
    const group = new THREE.Group();
    group.renderOrder = 10;

    const coreMat = createGlowMaterial(COLOR_ORB_CORE, 0.95);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), coreMat);
    core.scale.setScalar(0.35);
    group.add(core);

    const ringSpecs = [
      { color: COLOR_RING_INNER, startOpacity: 0.9, endScale: 2.4, radius: 0.55 },
      { color: COLOR_RING_OUTER, startOpacity: 0.7, endScale: 3.2, radius: 0.7 },
    ] as const;

    const rings = ringSpecs.map(spec => {
      const material = createGlowMaterial(spec.color, spec.startOpacity);
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(spec.radius * 0.7, spec.radius, 32),
        material,
      );
      mesh.scale.setScalar(0.2);
      group.add(mesh);
      return { mesh, material, startOpacity: spec.startOpacity, endScale: spec.endScale };
    });

    const burstMat = createGlowMaterial(COLOR_BURST, 0.65);
    const burst = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), burstMat);
    burst.scale.setScalar(0.25);
    group.add(burst);

    group.userData.rings = rings;
    group.userData.burst = burst;
    group.userData.core = core;
    group.userData.elapsedTime = 0;
    group.userData.prevElapsedTime = 0;

    return group;
  }

  protected updateObject(explosion: THREE.Object3D, delta: number, returnToPool: () => void): void {
    explosion.userData.prevElapsedTime = explosion.userData.elapsedTime;
    explosion.userData.elapsedTime += delta;

    if (explosion.userData.elapsedTime >= EXPLOSION_DURATION) {
      this.removeFromScene(explosion);
      explosion.visible = false;
      returnToPool();
    }
  }

  protected updateObjectRender(explosion: THREE.Object3D, alpha: number): void {
    const core = explosion.userData.core;
    const burst = explosion.userData.burst;
    const rings = explosion.userData.rings;

    const elapsedTime =
      explosion.userData.elapsedTime * alpha + explosion.userData.prevElapsedTime * (1 - alpha);
    const t = Math.min(elapsedTime / EXPLOSION_DURATION, 1);
    const easeOut = 1 - (1 - t) * (1 - t);

    core.scale.setScalar(0.35 + 0.9 * easeOut);
    core.material.opacity = 0.95 * (1 - t);

    burst.scale.setScalar(0.25 + 1.8 * easeOut);
    burst.material.opacity = 0.65 * (1 - t);

    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i];
      const ringT = Math.min(t * 1.2, 1);
      ring.mesh.scale.setScalar(0.2 + (ring.endScale - 0.2) * ringT);
      ring.mesh.rotation.x = i === 0 ? Math.PI * 0.2 : Math.PI * 0.55;
      ring.mesh.rotation.y = i === 0 ? 0 : Math.PI * 0.35;
      ring.material.opacity = ring.startOpacity * (1 - ringT);
    }
  }
}
