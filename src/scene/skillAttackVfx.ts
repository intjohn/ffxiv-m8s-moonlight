import * as THREE from 'three';
import { playSfx } from '../audio/audioManager.ts';
import { getBossHitImpactPoint } from '../mechanics/bossCloneMesh.ts';
import {
  SKILL_BOSS_VIBRATE_MS,
  SKILL_HIT_EXPLOSION_MS,
  SKILL_ORB_FLIGHT_MS,
} from '../mechanics/timing.ts';
import { gTimer } from '../events/eventTimer.ts';

const ORB_START_Y = 1.2;
const ORB_RADIUS = 0.28;
const TRAIL_RADIUS = 0.16;
const VIBRATE_AMPLITUDE = 0.1;

const COLORS = {
  orb: 0x88ddff,
  orbCore: 0xffffff,
  ringOuter: 0x44aaff,
  ringInner: 0xaaffee,
} as const;

let vibrateToken = 0;
let vibrateBase: THREE.Vector3 | null = null;

function createGlowMaterial(color: number, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    depthTest: false,
  });
}

function disposeObject(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      mat.dispose();
    }
  });
}

function playHitExplosion(scene: THREE.Scene, position: THREE.Vector3): void {
  const group = new THREE.Group();
  group.position.copy(position);
  group.renderOrder = 10;
  scene.add(group);

  playSfx('playerAttackHit', group);

  const coreMat = createGlowMaterial(COLORS.orbCore, 0.95);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), coreMat);
  core.scale.setScalar(0.35);
  group.add(core);

  const ringSpecs = [
    { color: COLORS.ringInner, startOpacity: 0.9, endScale: 2.4, radius: 0.55 },
    { color: COLORS.ringOuter, startOpacity: 0.7, endScale: 3.2, radius: 0.7 },
  ] as const;

  const rings = ringSpecs.map((spec) => {
    const material = createGlowMaterial(spec.color, spec.startOpacity);
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(spec.radius * 0.7, spec.radius, 32),
      material
    );
    mesh.scale.setScalar(0.2);
    group.add(mesh);
    return { mesh, material, startOpacity: spec.startOpacity, endScale: spec.endScale };
  });

  const burstMat = createGlowMaterial(COLORS.orb, 0.65);
  const burst = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), burstMat);
  burst.scale.setScalar(0.25);
  group.add(burst);

  const startTime = gTimer.getElapsed();
  const duration = SKILL_HIT_EXPLOSION_MS;

  function step() {
    const t = Math.min((gTimer.getElapsed() - startTime) / duration, 1);
    const easeOut = 1 - (1 - t) * (1 - t);

    core.scale.setScalar(0.35 + 0.9 * easeOut);
    coreMat.opacity = 0.95 * (1 - t);

    burst.scale.setScalar(0.25 + 1.8 * easeOut);
    burstMat.opacity = 0.65 * (1 - t);

    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i];
      const ringT = Math.min(t * 1.2, 1);
      ring.mesh.scale.setScalar(0.2 + (ring.endScale - 0.2) * ringT);
      ring.mesh.rotation.x = i === 0 ? Math.PI * 0.2 : Math.PI * 0.55;
      ring.mesh.rotation.y = i === 0 ? 0 : Math.PI * 0.35;
      ring.material.opacity = ring.startOpacity * (1 - ringT);
    }

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      scene.remove(group);
      disposeObject(group);
    }
  }
  requestAnimationFrame(step);
}

function vibrateBoss(boss: THREE.Group): void {
  if (vibrateBase === null) {
    vibrateBase = boss.position.clone();
  } else {
    boss.position.copy(vibrateBase);
  }

  const base = vibrateBase.clone();
  const token = ++vibrateToken;
  const startTime = gTimer.getElapsed();
  const duration = SKILL_BOSS_VIBRATE_MS;

  function step() {
    if (token !== vibrateToken) return;

    const elapsed = gTimer.getElapsed() - startTime;
    const t = Math.min(elapsed / duration, 1);
    const decay = 1 - t;
    const amp = VIBRATE_AMPLITUDE * decay;
    const phase = elapsed * 0.09;

    boss.position.x = base.x + Math.sin(phase * 1.7) * amp;
    boss.position.z = base.z + Math.cos(phase * 2.1) * amp;
    boss.position.y = base.y;

    if (t < 1) {
      requestAnimationFrame(step);
    } else if (token === vibrateToken) {
      boss.position.copy(base);
    }
  }
  requestAnimationFrame(step);
}

export function playSkillAttackVfx(
  scene: THREE.Scene,
  fromPos: THREE.Vector3,
  boss: THREE.Group,
  onImpact?: () => void
): void {
  const start = new THREE.Vector3(fromPos.x, fromPos.y + ORB_START_Y, fromPos.z);
  const end = getBossHitImpactPoint(boss, start);

  const orbGroup = new THREE.Group();
  orbGroup.position.copy(start);
  orbGroup.renderOrder = 10;
  scene.add(orbGroup);

  const coreMat = createGlowMaterial(COLORS.orbCore, 1);
  const core = new THREE.Mesh(new THREE.SphereGeometry(ORB_RADIUS * 0.45, 10, 8), coreMat);
  orbGroup.add(core);

  const shellMat = createGlowMaterial(COLORS.orb, 0.75);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(ORB_RADIUS, 12, 10), shellMat);
  orbGroup.add(shell);

  const trailMat = createGlowMaterial(COLORS.orb, 0.4);
  const trail = new THREE.Mesh(new THREE.SphereGeometry(TRAIL_RADIUS, 8, 6), trailMat);
  trail.position.set(0, 0, 0);
  orbGroup.add(trail);

  const startTime = gTimer.getElapsed();
  const duration = SKILL_ORB_FLIGHT_MS;
  const prevPos = start.clone();

  function step() {
    const t = Math.min((gTimer.getElapsed() - startTime) / duration, 1);
    const eased = t * t;

    orbGroup.position.lerpVectors(start, end, eased);

    const travel = new THREE.Vector3().subVectors(orbGroup.position, prevPos);
    if (travel.lengthSq() > 0.0001) {
      trail.position.copy(travel.clone().normalize().multiplyScalar(-0.35));
    }
    prevPos.copy(orbGroup.position);

    const pulse = 1 + 0.12 * Math.sin(t * Math.PI * 6);
    shell.scale.setScalar(pulse);
    core.scale.setScalar(pulse);

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      scene.remove(orbGroup);
      disposeObject(orbGroup);
      playHitExplosion(scene, end);
      vibrateBoss(boss);
      onImpact?.();
    }
  }
  requestAnimationFrame(step);
}
