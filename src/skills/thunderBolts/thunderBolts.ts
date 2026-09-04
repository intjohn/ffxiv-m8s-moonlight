import * as THREE from 'three';
import { Object3dPool } from '@/utils/object3dPool';
import { createGlowMaterial } from '@/utils/createMaterial';
import { ThunderBoltExplosion } from './thunderBoltExplosion';

const DEFAULT_POOL_SIZE = 5;

const COLOR_ORB = 0x88ddff;
const COLOR_ORB_CORE = 0xffffff;

const ORB_CORE_OPACITY = 1;
const ORB_OPACITY = 0.75;
const TRAIL_OPACITY = 0.4;

const ORB_RADIUS = 0.28;
const TRAIL_RADIUS = 0.16;
const PULSE_AMPLITUDE = 0.12;

const ORB_FLIGHT_SPEED = 6;
const ACCELERATE_DURATION = 0.2;
const PULSE_FREQUENCY = 6 * Math.PI; // 3 pulse per second

export type ThunderBoltsProps = {
  addToScene: (obj: THREE.Object3D) => void;
  removeFromScene: (obj: THREE.Object3D) => void;
};

export class ThunderBolts extends Object3dPool {
  private addToScene: (obj: THREE.Object3D) => void;
  private removeFromScene: (obj: THREE.Object3D) => void;
  private explosionPool: ThunderBoltExplosion;

  constructor(props: ThunderBoltsProps) {
    super(DEFAULT_POOL_SIZE);
    this.addToScene = props.addToScene;
    this.removeFromScene = props.removeFromScene;
    this.explosionPool = new ThunderBoltExplosion({
      addToScene: this.addToScene,
      removeFromScene: this.removeFromScene,
    });
  }

  public shootbolt(startPos: THREE.Vector3, endPos: THREE.Vector3, onHit?: () => void) {
    const bolt = this.getFromPool();
    bolt.position.copy(startPos);
    bolt.lookAt(endPos);
    bolt.userData.prevElapsedTime = 0;
    bolt.userData.elapsedTime = 0;
    bolt.userData.endPos = endPos;
    bolt.userData.onHit = onHit;
    bolt.userData.prevPos = startPos.clone();
    bolt.userData.currPos = startPos.clone();
    bolt.userData.velocity = new THREE.Vector3().subVectors(endPos, startPos).normalize();
    bolt.userData.distance = startPos.distanceTo(endPos);
    bolt.userData.trailOffset = new THREE.Vector3(0, 0, 0);
    bolt.visible = true;
    this.addToScene(bolt);
  }

  public update(delta: number) {
    super.update(delta);
    this.explosionPool.update(delta);
  }

  public updateRender(alpha: number, now: number) {
    super.updateRender(alpha, now);
    this.explosionPool.updateRender(alpha, now);
  }

  protected createObject(): THREE.Object3D {
    const orbGroup = new THREE.Group();
    orbGroup.renderOrder = 10;

    const coreMat = createGlowMaterial(COLOR_ORB_CORE, ORB_CORE_OPACITY);
    const core = new THREE.Mesh(new THREE.SphereGeometry(ORB_RADIUS * 0.45, 10, 8), coreMat);
    orbGroup.add(core);

    const shellMat = createGlowMaterial(COLOR_ORB, ORB_OPACITY);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(ORB_RADIUS, 12, 10), shellMat);
    orbGroup.add(shell);

    const trailMat = createGlowMaterial(COLOR_ORB, TRAIL_OPACITY);
    const trail = new THREE.Mesh(new THREE.SphereGeometry(TRAIL_RADIUS, 8, 6), trailMat);
    trail.position.set(0, 0, 0);
    orbGroup.add(trail);
    orbGroup.userData.trail = trail;
    orbGroup.userData.shell = shell;
    orbGroup.userData.core = core;

    return orbGroup;
  }

  protected updateObject(bolt: THREE.Object3D, delta: number, returnToPool: () => void): void {
    bolt.userData.prevElapsedTime = bolt.userData.elapsedTime;
    bolt.userData.elapsedTime += delta;
    const t = Math.min(bolt.userData.elapsedTime / ACCELERATE_DURATION, 1);
    const speed = ORB_FLIGHT_SPEED * (1 + 2 * t);
    bolt.userData.prevPos.copy(bolt.userData.currPos);
    bolt.userData.currPos.addScaledVector(bolt.userData.velocity, speed * delta);
    bolt.userData.distance -= speed * delta;

    const travel = new THREE.Vector3().subVectors(bolt.userData.currPos, bolt.userData.prevPos);
    if (travel.lengthSq() > 0.0001) {
      bolt.userData.trailOffset.z = -0.25;
    }

    if (bolt.userData.distance <= 0) {
      bolt.userData.onHit?.();
      this.explosionPool.explodeAt(bolt.userData.currPos);
      this.removeFromScene(bolt);
      bolt.visible = false;
      returnToPool();
    }
  }

  protected updateObjectRender(bolt: THREE.Object3D, alpha: number): void {
    const trail = bolt.userData.trail;
    const shell = bolt.userData.shell;
    const core = bolt.userData.core;

    bolt.position.lerpVectors(bolt.userData.prevPos, bolt.userData.currPos, alpha);
    trail.position.copy(bolt.userData.trailOffset);

    const elapsedTime =
      bolt.userData.elapsedTime * alpha + bolt.userData.prevElapsedTime * (1 - alpha);
    const pulse = 1 + PULSE_AMPLITUDE * Math.sin(elapsedTime * PULSE_FREQUENCY);
    shell.scale.setScalar(pulse);
    core.scale.setScalar(pulse);
  }
}
