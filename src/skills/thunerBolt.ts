import * as THREE from 'three';
import { playSfx } from '../audio/audioManager.ts';
import { disposeObject } from '@/utils/disposeObject';

const DEFAULT_BOLT_COUNT = 5;

const COLOR_ORB = 0x88ddff;
const COLOR_ORB_CORE = 0xffffff;
const COLOR_RING_OUTER = 0x44aaff;
const COLOR_RING_INNER = 0xaaffee;

const ORB_RADIUS = 0.28;
const TRAIL_RADIUS = 0.16;

const ORB_FLIGHT_SPEED = 6;
const ACCELERATE_DURATION = 0.2;
const EXPLOSION_DURATION = 0.35;

function createGlowMaterial(color: number, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    depthTest: false,
  });
}

function createBolt(): THREE.Group {
  const orbGroup = new THREE.Group();
  orbGroup.renderOrder = 10;

  const coreMat = createGlowMaterial(COLOR_ORB_CORE, 1);
  const core = new THREE.Mesh(new THREE.SphereGeometry(ORB_RADIUS * 0.45, 10, 8), coreMat);
  orbGroup.add(core);

  const shellMat = createGlowMaterial(COLOR_ORB, 0.75);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(ORB_RADIUS, 12, 10), shellMat);
  orbGroup.add(shell);

  const trailMat = createGlowMaterial(COLOR_ORB, 0.4);
  const trail = new THREE.Mesh(new THREE.SphereGeometry(TRAIL_RADIUS, 8, 6), trailMat);
  trail.position.set(0, 0, 0);
  orbGroup.add(trail);
  orbGroup.userData.trail = trail;
  orbGroup.userData.shell = shell;
  orbGroup.userData.core = core;

  return orbGroup;
}

function createExplosion(): THREE.Group {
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

  const burstMat = createGlowMaterial(COLOR_ORB, 0.65);
  const burst = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), burstMat);
  burst.scale.setScalar(0.25);
  group.add(burst);

  group.userData.rings = rings;
  group.userData.burst = burst;
  group.userData.core = core;
  group.userData.elapsedTime = 0;

  return group;
}

export interface ThunderBoltProps {
  addToScene: (obj: THREE.Object3D) => void;
  removeFromScene: (obj: THREE.Object3D) => void;
}

export class ThunderBolt {
  private boltPool: THREE.Group[] = [];
  private explosionPool: THREE.Group[] = [];
  private addToScene: (obj: THREE.Object3D) => void;
  private removeFromScene: (obj: THREE.Object3D) => void;
  private activeBolts: THREE.Group[] = [];
  private activeExplosions: THREE.Group[] = [];

  constructor(props: ThunderBoltProps) {
    this.addToScene = props.addToScene;
    this.removeFromScene = props.removeFromScene;
    this.initPool();
  }

  shootbolt(startPos: THREE.Vector3, endPos: THREE.Vector3, onHit?: () => void) {
    let bolt = this.boltPool.pop();
    if (!bolt) {
      bolt = createBolt();
    }
    bolt.position.copy(startPos);
    bolt.lookAt(endPos);
    bolt.userData.elapsedTime = 0;
    bolt.userData.endPos = endPos;
    bolt.userData.onHit = onHit;
    bolt.userData.prevPos = startPos.clone();
    bolt.userData.currPos = startPos.clone();
    bolt.userData.velocity = new THREE.Vector3().subVectors(endPos, startPos).normalize();
    bolt.userData.distance = startPos.distanceTo(endPos);
    bolt.userData.trailOffset = new THREE.Vector3(0, 0, 0);
    bolt.visible = true;
    this.activeBolts.push(bolt);
    this.addToScene(bolt);
  }

  update(delta: number) {
    for (const bolt of this.activeBolts) {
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
        this.explode(bolt.userData.currPos);
        this.removeFromScene(bolt);
        this.activeBolts.splice(this.activeBolts.indexOf(bolt), 1);
        this.boltPool.push(bolt);
        bolt.visible = false;
      }
    }

    for (const explosion of this.activeExplosions) {
      explosion.userData.elapsedTime += delta;

      if (explosion.userData.elapsedTime >= EXPLOSION_DURATION) {
        this.removeFromScene(explosion);
        this.activeExplosions.splice(this.activeExplosions.indexOf(explosion), 1);
        this.explosionPool.push(explosion);
        explosion.visible = false;
      }
    }
  }

  // Unlimited FPS update for thunder bolt animation
  updateRender(now: number, alpha: number) {
    alpha = Math.max(Math.min(alpha, 1), 0);

    for (const bolt of this.activeBolts) {
      const trail = bolt.userData.trail;
      const shell = bolt.userData.shell;
      const core = bolt.userData.core;

      bolt.position.lerpVectors(bolt.userData.prevPos, bolt.userData.currPos, alpha);
      trail.position.copy(bolt.userData.trailOffset);

      const pulse = 1 + 0.12 * Math.sin(now * 6 * Math.PI);
      shell.scale.setScalar(pulse);
      core.scale.setScalar(pulse);
    }

    for (const explosion of this.activeExplosions) {
      const core = explosion.userData.core;
      const burst = explosion.userData.burst;
      const rings = explosion.userData.rings;

      const t = Math.min(explosion.userData.elapsedTime / EXPLOSION_DURATION, 1);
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

  private initPool() {
    for (let i = 0; i < DEFAULT_BOLT_COUNT; i++) {
      const bolt = createBolt();
      bolt.visible = false;
      this.boltPool.push(bolt);
      const explosion = createExplosion();
      explosion.visible = false;
      this.explosionPool.push(explosion);
    }
  }

  private explode(position: THREE.Vector3) {
    let explosion = this.explosionPool.pop();
    if (!explosion) {
      explosion = createExplosion();
    }
    explosion.position.copy(position);
    explosion.userData.elapsedTime = 0;
    explosion.visible = true;
    this.activeExplosions.push(explosion);
    this.addToScene(explosion);
    playSfx('playerAttackHit', explosion);
  }

  destroy() {
    for (const bolt of this.activeBolts) {
      this.removeFromScene(bolt);
      disposeObject(bolt);
    }
    for (const explosion of this.activeExplosions) {
      this.removeFromScene(explosion);
      disposeObject(explosion);
    }
    for (const bolt of this.boltPool) {
      disposeObject(bolt);
    }
    for (const explosion of this.explosionPool) {
      disposeObject(explosion);
    }
    this.activeBolts = [];
    this.activeExplosions = [];
    this.boltPool = [];
    this.explosionPool = [];
  }
}
