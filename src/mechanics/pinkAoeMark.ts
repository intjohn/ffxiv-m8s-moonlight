import * as THREE from 'three';
import { disposeObject } from '../utils/disposeObject';
import { gTimer } from '../events/eventTimer';
import { PINK_CIRCLE_RADIUS } from '../constants';
import { createGroundMaterial } from '../scene/aoeResolveVfx';
import { PINK_RESOLVE_FLASH_DURATION } from './timing';
import { cameraContext } from '../camera/cameraContext';

const BLINK_RATE = 2 * Math.PI;

function createFlowDiamond(): THREE.Mesh {
  const diamond = new THREE.Shape();
  diamond.moveTo(0.5, 0);
  diamond.lineTo(0, 0.75);
  diamond.lineTo(-0.5, 0);
  diamond.lineTo(0, -0.75);
  diamond.closePath();
  const geometry = new THREE.ShapeGeometry(diamond);
  const material = new THREE.MeshBasicMaterial({
    color: 0xbb4488,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geometry, material);
}

function createPinkCircle(): THREE.Mesh {
  const geometry = new THREE.RingGeometry(PINK_CIRCLE_RADIUS - 0.5, PINK_CIRCLE_RADIUS, 32);
  const material = new THREE.MeshBasicMaterial({
    color: 0xff44aa,
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.1;
  return mesh;
}

function createPinkCircleExplosion(): THREE.Mesh {
  const material = createGroundMaterial(0xff44aa, 0.6);
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(PINK_CIRCLE_RADIUS, 48),
    material
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function createPinkBlink(): THREE.Group {
  const group = new THREE.Group();
  const diamond = createFlowDiamond();
  group.add(diamond);
  const circle = createPinkCircle();
  group.add(circle);
  group.userData.diamond = diamond;
  diamond.position.y = 4.5;
  group.userData.circle = circle;
  return group;
}

export class PinkAoeMark {
  private blink: THREE.Group;
  private flash: THREE.Mesh | null = null;
  private effect: THREE.Group;
  private startTime: number = 0;
  private resolveTime: number = 0;
  private onExploded?: () => void;
  private done: boolean = false;
  private resolved: boolean = false;

  constructor(onExploded?: () => void) {
    this.startTime = gTimer.getElapsed();
    this.effect = new THREE.Group();
    this.blink = createPinkBlink();
    this.effect.add(this.blink);
    this.onExploded = onExploded;
  }

  getEffect(): THREE.Group {
    return this.effect;
  }

  updateRender(now: number) {
    if (!this.done) {
      if (!this.resolved) {
        this.updateBlink(now);
      } else {
        this.updateFlash(now);
      }
    }
  }

  resolve(now: number) {
    this.resolved = true;
    this.resolveTime = now;
    this.effect.remove(this.blink);
    disposeObject(this.blink);
    this.flash = createPinkCircleExplosion();
    this.effect.add(this.flash);
  }

  dispose() {
    this.done = true;
    this.effect.parent?.remove(this.effect);
    disposeObject(this.blink);
    if (this.flash) {
      disposeObject(this.flash);
    }
    this.effect.clear();
  }

  private updateBlink(now: number) {
    const elapsed = now - this.startTime;
    const opacity = 0.35 + Math.sin(elapsed * BLINK_RATE) * 0.25;
    const mat = this.blink.userData.circle.material as THREE.MeshBasicMaterial;
    mat.opacity = opacity;
    mat.needsUpdate = true;
    const diamond = this.blink.userData.diamond as THREE.Mesh;
    diamond.rotation.y = cameraContext.horizontalAngle - (this.effect.parent?.parent?.rotation.y ?? 0);
  }

  private updateFlash(now: number) {
    if (this.flash) {
      const elapsed = now - this.resolveTime;
      const t = Math.min(elapsed / PINK_RESOLVE_FLASH_DURATION, 1);
      const opacity = 0.6 * (1 - t);
      const scale = 1 + 0.08 * t;
      const mat = this.flash.material as THREE.MeshBasicMaterial;
      mat.opacity = opacity;
      mat.needsUpdate = true;
      this.flash.scale.set(scale, scale, scale);

      if (t >= 1) {
        this.done = true;
        this.effect.remove(this.flash);
        disposeObject(this.flash);
        this.flash = null;
        this.onExploded?.();
      }
    }
  }
}