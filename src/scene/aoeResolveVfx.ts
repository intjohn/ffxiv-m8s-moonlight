import * as THREE from 'three';
import { playSfx } from '../audio/audioManager.ts';
import { PINK_CIRCLE_RADIUS, STACK_CIRCLE_RADIUS } from '../constants.ts';
import {
  PINK_RESOLVE_FLASH_MS,
  STACK_RESOLVE_EXPLOSION_MS,
} from '../mechanics/timing.ts';
import { gTimer } from '../events/eventTimer.ts';

function createGroundMaterial(color: number, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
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

export function playPinkResolveFlash(
  scene: THREE.Scene,
  positions: THREE.Vector3[]
): void {
  if (positions.length === 0) return;

  const flashes: { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial }[] = [];

  for (const pos of positions) {
    const material = createGroundMaterial(0xff44aa, 0.6);
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(PINK_CIRCLE_RADIUS, 48),
      material
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.12, pos.z);
    scene.add(mesh);
    flashes.push({ mesh, material });
  }

  const startTime = gTimer.getElapsed();
  const duration = PINK_RESOLVE_FLASH_MS;

  function step() {
    const t = Math.min((gTimer.getElapsed() - startTime) / duration, 1);
    const opacity = 0.6 * (1 - t);
    const scale = 1 + 0.08 * t;

    for (const { mesh, material } of flashes) {
      material.opacity = opacity;
      mesh.scale.set(scale, scale, scale);
    }

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      for (const { mesh } of flashes) {
        scene.remove(mesh);
        disposeObject(mesh);
      }
    }
  }
  requestAnimationFrame(step);
}

export function playStackResolveExplosion(
  scene: THREE.Scene,
  position: THREE.Vector3
): void {
  const group = new THREE.Group();
  group.position.set(position.x, 0, position.z);
  scene.add(group);

  playSfx('stackAOE');

  const coreMat = createGroundMaterial(0xffee88, 0.85);
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(STACK_CIRCLE_RADIUS, 48),
    coreMat
  );
  core.rotation.x = -Math.PI / 2;
  core.position.y = 0.14;
  core.scale.setScalar(0.3);
  group.add(core);

  const ringSpecs = [
    { color: 0xffcc00, startOpacity: 0.9, endScale: 1.35, y: 0.16 },
    { color: 0xff8800, startOpacity: 0.7, endScale: 1.55, y: 0.18 },
  ] as const;

  const rings = ringSpecs.map((spec) => {
    const material = createGroundMaterial(spec.color, spec.startOpacity);
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(STACK_CIRCLE_RADIUS * 0.85, STACK_CIRCLE_RADIUS, 48),
      material
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = spec.y;
    mesh.scale.setScalar(0.25);
    group.add(mesh);
    return { mesh, material, startOpacity: spec.startOpacity, endScale: spec.endScale };
  });

  const pillarMat = createGroundMaterial(0xffee88, 0.55);
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 1, 12),
    pillarMat
  );
  pillar.position.y = 0.5;
  pillar.scale.set(1, 0.2, 1);
  group.add(pillar);

  const startTime = gTimer.getElapsed();
  const duration = STACK_RESOLVE_EXPLOSION_MS;

  function step() {
    const t = Math.min((gTimer.getElapsed() - startTime) / duration, 1);
    const easeOut = 1 - (1 - t) * (1 - t);

    const coreScale = 0.3 + 0.7 * easeOut;
    core.scale.setScalar(coreScale);
    coreMat.opacity = 0.85 * (1 - t);

    for (const ring of rings) {
      const ringT = Math.min(t * 1.25, 1);
      ring.mesh.scale.setScalar(0.25 + (ring.endScale - 0.25) * ringT);
      ring.material.opacity = ring.startOpacity * (1 - ringT);
    }

    pillar.scale.set(1 + easeOut * 1.6, 0.2 + easeOut * 3.8, 1 + easeOut * 1.6);
    pillar.position.y = 0.5 + easeOut * 1.4;
    pillarMat.opacity = 0.55 * (1 - t);

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      scene.remove(group);
      disposeObject(group);
    }
  }
  requestAnimationFrame(step);
}
