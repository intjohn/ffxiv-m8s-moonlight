import * as THREE from 'three';
import { gTimer } from "../events/eventTimer";
import { STACK_CIRCLE_RADIUS } from '../constants';
import { disposeObject } from '../utils/disposeObject';
import { STACK_RESOLVE_FLASH_DURATION } from './timing';
import { cameraContext } from '../camera/cameraContext.ts';

const STACK_RING_WIDTH = 0.45;
const STACK_ARROW_RADIUS = STACK_CIRCLE_RADIUS;
const STACK_MARK_COLOR = 0xffffaa;
const STACK_TAIL_OFFSETS = [0.6, 1.2, 1.8];
const STACK_TAIL_COLORS = [0xffff88, 0xffcc44, 0xff8800];
const STACK_TAIL_OPACITIES = [0.55, 0.35, 0.2];
const STACK_TAIL_SCALES = [0.75, 0.55, 0.4];

const EXPLODE_WAVE_SPECS = [
  { color: 0xffcc00, startOpacity: 0.9, endScale: 1.35, y: 0.16 },
  { color: 0xff8800, startOpacity: 0.7, endScale: 1.55, y: 0.18 },
] as const;

const CHEVRON_SPECS = [
  { color: 0xffc088, opacity: 0.95, scale: 0.65, y: 3.6 },
  { color: 0xffb880, opacity: 0.8, scale: 0.55, y: 4.4 },
  { color: 0xffb078, opacity: 0.65, scale: 0.45, y: 5.2 },
] as const;

function createGlowMaterial(color: number, opacity: number, side: THREE.Side = THREE.FrontSide): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    depthTest: false,
    side,
  });
}

function createArrowMesh(
  color = STACK_MARK_COLOR,
  opacity = 0.85,
  scale = 1,
  side: THREE.Side = THREE.FrontSide
): THREE.Mesh {
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 2.0 * scale);
  arrowShape.lineTo(-1.0 * scale, 0);
  arrowShape.lineTo(1.0 * scale, 0);
  arrowShape.lineTo(0, 2.0 * scale);

  return new THREE.Mesh(
    new THREE.ShapeGeometry(arrowShape),
    createGlowMaterial(color, opacity, side)
  );
}

function addGroundArrowWithTails(
  group: THREE.Group,
  x: number,
  z: number,
  ry: number,
  materials: THREE.MeshBasicMaterial[],
  animatedMeshes: THREE.Mesh[]
): void {
  const outwardX = x === 0 ? 0 : Math.sign(x);
  const outwardZ = z === 0 ? 0 : Math.sign(z);

  const head = createArrowMesh(0xffffaa, 0.95);
  head.rotation.x = -Math.PI / 2;
  head.rotation.z = ry;
  head.position.set(x, 0.2, z);
  group.add(head);
  materials.push(head.material as THREE.MeshBasicMaterial);
  animatedMeshes.push(head);

  for (let i = 0; i < STACK_TAIL_OFFSETS.length; i++) {
    const offset = STACK_TAIL_OFFSETS[i];
    const tail = createArrowMesh(
      STACK_TAIL_COLORS[i],
      STACK_TAIL_OPACITIES[i],
      STACK_TAIL_SCALES[i]
    );
    tail.rotation.x = -Math.PI / 2;
    tail.rotation.z = ry;
    tail.position.set(x + outwardX * offset, 0.15 - i * 0.02, z + outwardZ * offset);
    group.add(tail);
    materials.push(tail.material as THREE.MeshBasicMaterial);
    animatedMeshes.push(tail);
  }
}

function createStackMark(): THREE.Group {
  const group = new THREE.Group();
  const materials: THREE.MeshBasicMaterial[] = [];
  const animatedMeshes: THREE.Mesh[] = [];

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(STACK_CIRCLE_RADIUS - STACK_RING_WIDTH, STACK_CIRCLE_RADIUS, 64),
    createGlowMaterial(0xffffcc, 0.75)
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
  materials.push(ring.material as THREE.MeshBasicMaterial);
  animatedMeshes.push(ring);

  const directions = [
    { x: 0, z: -STACK_ARROW_RADIUS, ry: Math.PI },
    { x: 0, z: STACK_ARROW_RADIUS, ry: 0 },
    { x: STACK_ARROW_RADIUS, z: 0, ry: Math.PI / 2 },
    { x: -STACK_ARROW_RADIUS, z: 0, ry: -Math.PI / 2 },
  ];

  for (const dir of directions) {
    addGroundArrowWithTails(group, dir.x, dir.z, dir.ry, materials, animatedMeshes);
  }

  // const pillarHeight = 4.2;
  // const pillar = new THREE.Mesh(
  //   new THREE.CylinderGeometry(0.06, 0.12, pillarHeight, 8),
  //   createGlowMaterial(0xffaa33, 0.45)
  // );
  // pillar.position.y = pillarHeight / 2 + 0.2;
  // group.add(pillar);
  // materials.push(pillar.material as THREE.MeshBasicMaterial);

  const chevrons = new THREE.Group();

  for (const { color, opacity, scale, y } of CHEVRON_SPECS) {
    const chevron = createArrowMesh(color, opacity, scale, THREE.DoubleSide);
    chevron.rotation.x = Math.PI;
    chevron.position.set(0, y, 0);
    chevrons.add(chevron);
    materials.push(chevron.material as THREE.MeshBasicMaterial);
    animatedMeshes.push(chevron);
  }

  group.add(chevrons);

  // const downArrow = createArrowMesh(0xffffaa, 0.95);
  // downArrow.rotation.x = Math.PI;
  // downArrow.position.set(0, 5.2, 0);
  // group.add(downArrow);
  // materials.push(downArrow.material as THREE.MeshBasicMaterial);
  // animatedMeshes.push(downArrow);

  group.userData.isStackMark = true;
  group.userData.materials = materials;
  group.userData.baseOpacities = materials.map((m) => m.opacity);
  group.userData.animatedMeshes = animatedMeshes;
  group.userData.baseScales = animatedMeshes.map((m) => m.scale.clone());
  group.userData.chevrons = chevrons;

  return group;
}

function createGroundMaterial(color: number, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export class StackAoeMark {
  private effect: THREE.Group;
  private blink: THREE.Group;
  private flash: THREE.Group | null = null;
  private startTime: number = 0;
  private resolveTime: number = 0;
  private onExploded?: () => void;
  private done: boolean = false;
  private resolved: boolean = false;
  private explodeWaves: { mesh: THREE.Mesh, material: THREE.MeshBasicMaterial, startOpacity: number, endScale: number }[] = [];
  private explodeCore: THREE.Mesh | null = null;
  private explodePillar: THREE.Mesh | null = null;

  constructor(onExploded?: () => void) {
    this.startTime = gTimer.getElapsed();
    this.blink = createStackMark();
    this.effect = new THREE.Group();
    this.effect.add(this.blink);
    this.onExploded = onExploded;
  }

  getEffect(): THREE.Group {
    return this.effect;
  }

  resolve(now: number) {
    this.resolveTime = now;
    this.resolved = true;
    this.effect.remove(this.blink);
    disposeObject(this.blink);
    this.flash = this.createStackAoeFlash();
    this.effect.add(this.flash);
  }

  updateRender(now: number) {
    if (!this.done) {
      if (!this.resolved) {
        this.drawBlink(now);
      } else {
        this.drawFlash(now);
      }
    }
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

  private drawBlink(now: number) {
    const t = now - this.startTime;
    const r = t - Math.floor(t);
    const pulse = 0.5 + 0.5 * Math.sin(r * Math.PI * 2);
    const opacity = 0.5 + 0.5 * pulse;
    const scaleFactor = 0.92 + 0.16 * pulse;

    const mark = this.blink;

    const materials = mark.userData.materials as THREE.MeshBasicMaterial[];
    const baseOpacities = mark.userData.baseOpacities as number[] | undefined;
    for (let i = 0; i < materials.length; i++) {
      const base = baseOpacities?.[i] ?? 1;
      materials[i].opacity = opacity * base;
    }

    const animatedMeshes = mark.userData.animatedMeshes as THREE.Mesh[];
    const baseScales = mark.userData.baseScales as THREE.Vector3[];
    animatedMeshes.forEach((mesh, i) => {
      mesh.scale.set(
        baseScales[i].x * scaleFactor,
        baseScales[i].y * scaleFactor,
        baseScales[i].z * scaleFactor
      );
    });

    const chevrons = mark.userData.chevrons as THREE.Group;
    chevrons.rotation.y = cameraContext.horizontalAngle - (this.effect.parent?.parent?.rotation.y ?? 0);
  }

  private drawFlash(now: number) {
    const t = Math.min((now - this.resolveTime) / STACK_RESOLVE_FLASH_DURATION, 1);
    const easeOut = 1 - (1 - t) * (1 - t);

    const coreScale = 0.3 + 0.7 * easeOut;
    this.explodeCore?.scale.setScalar(coreScale);
    (this.explodeCore?.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - t);

    for (const ring of this.explodeWaves) {
      const ringT = Math.min(t * 1.25, 1);
      ring.mesh.scale.setScalar(0.25 + (ring.endScale - 0.25) * ringT);
      ring.material.opacity = ring.startOpacity * (1 - ringT);
    }

    if (this.explodePillar) {
      this.explodePillar.scale.set(1 + easeOut * 1.6, 0.2 + easeOut * 3.8, 1 + easeOut * 1.6);
      this.explodePillar.position.y = 0.5 + easeOut * 1.4;
      (this.explodePillar.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - t);
    }

    if (t >= 1) {
      this.done = true;
      if (this.flash) {
        this.effect.remove(this.flash);
        disposeObject(this.flash);
        this.flash = null;
      }
      this.onExploded?.();
    }
  }

  private createStackAoeFlash(): THREE.Group {
    const group = new THREE.Group();
    const coreMat = createGroundMaterial(0xffee88, 0.85);
    this.explodeCore = new THREE.Mesh(
      new THREE.CircleGeometry(STACK_CIRCLE_RADIUS, 48),
      coreMat
    );
    this.explodeCore.rotation.x = -Math.PI / 2;
    this.explodeCore.position.y = 0.14;
    this.explodeCore.scale.setScalar(0.3);
    group.add(this.explodeCore);
  
    this.explodeWaves = EXPLODE_WAVE_SPECS.map((spec) => {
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
    this.explodePillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 1, 12),
      pillarMat
    );
    this.explodePillar.position.y = 0.5;
    this.explodePillar.scale.set(1, 0.2, 1);
    group.add(this.explodePillar);
  
    return group;
  }
}