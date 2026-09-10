import * as THREE from 'three';
import { Object3dPool } from '@/utils/object3dPool';
import { ThunderBoltExplosion } from './thunderBoltExplosion';
import { disposeObject } from '@/utils/disposeObject';
import { materialManager } from '@/utils/materialManager';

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

type ThunderBolt = {
  id: number;
  generation: number;
  group: THREE.Group;
  elapsed: number;
  prevElapsed: number;
  endPos: THREE.Vector3;
  onHit: (() => void) | null;
  prevPos: THREE.Vector3;
  currPos: THREE.Vector3;
  velocity: THREE.Vector3;
  distance: number;
  trailOffset: THREE.Vector3;
  core: THREE.Mesh;
  shell: THREE.Mesh;
  trail: THREE.Mesh;
}

export class ThunderBolts extends Object3dPool<ThunderBolt> {
  private addToScene: (obj: THREE.Object3D) => void;
  private removeFromScene: (obj: THREE.Object3D) => void;
  private explosionPool: ThunderBoltExplosion;
  private static id = 0;

  constructor(props: ThunderBoltsProps) {
    super(DEFAULT_POOL_SIZE);
    this.addToScene = props.addToScene;
    this.removeFromScene = props.removeFromScene;
    this.initPool();
    this.explosionPool = new ThunderBoltExplosion({
      addToScene: this.addToScene,
      removeFromScene: this.removeFromScene,
    });
  }

  public shootbolt(startPos: THREE.Vector3, endPos: THREE.Vector3, onHit?: () => void) {
    const bolt = this.getFromPool();
    bolt.group.position.copy(startPos);
    bolt.group.lookAt(endPos);
    bolt.elapsed = 0;
    bolt.prevElapsed = 0;
    bolt.endPos.copy(endPos);
    bolt.onHit = onHit ?? null;
    bolt.prevPos.copy(startPos);
    bolt.currPos.copy(startPos);
    bolt.velocity.subVectors(endPos, startPos).normalize();
    bolt.distance = startPos.distanceTo(endPos);
    bolt.trailOffset.set(0, 0, 0);
    this.addToScene(bolt.group);
  }

  public update(delta: number) {
    super.update(delta);
    this.explosionPool.update(delta);
  }

  public updateRender(alpha: number) {
    super.updateRender(alpha);
    this.explosionPool.updateRender(alpha);
  }

  protected createObject(): ThunderBolt {
    const orbGroup = new THREE.Group();
    orbGroup.renderOrder = 10;

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(ORB_RADIUS * 0.45, 10, 8),
      materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
        color: COLOR_ORB_CORE,
        opacity: ORB_CORE_OPACITY,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    );
    orbGroup.add(core);

    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(ORB_RADIUS, 12, 10),
      materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
        color: COLOR_ORB,
        opacity: ORB_OPACITY,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    );
    orbGroup.add(shell);

    const trail = new THREE.Mesh(
      new THREE.SphereGeometry(TRAIL_RADIUS, 8, 6),
      materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
        color: COLOR_ORB,
        opacity: TRAIL_OPACITY,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    );
    trail.position.set(0, 0, 0);
    orbGroup.add(trail);

    return {
      id: ThunderBolts.id++,
      generation: 0,
      group: orbGroup,
      elapsed: 0,
      prevElapsed: 0,
      endPos: new THREE.Vector3(),
      onHit: null,
      prevPos: new THREE.Vector3(),
      currPos: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      distance: 0,
      trailOffset: new THREE.Vector3(),
      core,
      shell,
      trail,
    };
  }

  protected updateObject(bolt: ThunderBolt, delta: number): void {
    bolt.prevElapsed = bolt.elapsed;
    bolt.elapsed += delta;
    const t = Math.min(bolt.elapsed / ACCELERATE_DURATION, 1);
    const speed = ORB_FLIGHT_SPEED * (1 + 2 * t);
    bolt.prevPos.copy(bolt.currPos);
    bolt.currPos.addScaledVector(bolt.velocity, speed * delta);
    bolt.distance -= speed * delta;

    const travel = new THREE.Vector3().subVectors(bolt.currPos, bolt.prevPos);
    if (travel.lengthSq() > 0.0001) {
      bolt.trailOffset.z = -0.25;
    }

    if (bolt.distance <= 0) {
      bolt.onHit?.();
      this.explosionPool.explodeAt(bolt.currPos);
      this.removeFromScene(bolt.group);
      this.returnToPool(bolt);
    }
  }

  protected updateObjectRender(bolt: ThunderBolt, alpha: number): void {
    const trail = bolt.trail;
    const shell = bolt.shell;
    const core = bolt.core;

    bolt.group.position.lerpVectors(bolt.prevPos, bolt.currPos, alpha);
    trail.position.copy(bolt.trailOffset);

    const elapsedTime =
      bolt.elapsed * alpha + bolt.prevElapsed * (1 - alpha);
    const pulse = 1 + PULSE_AMPLITUDE * Math.sin(elapsedTime * PULSE_FREQUENCY);
    shell.scale.setScalar(pulse);
    core.scale.setScalar(pulse);
  }

  protected disposeObject(bolt: ThunderBolt): void {
    disposeObject(bolt.group);
  }
}
