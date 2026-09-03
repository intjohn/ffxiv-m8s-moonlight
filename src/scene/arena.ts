import * as THREE from 'three';
import {
  CARDINAL_POSITIONS,
  DANGER_ZONE_RADIUS,
  DANGER_ZONE_WIDTH,
  FIELD_RADIUS,
  PINK_CIRCLE_RADIUS,
} from '../constants.ts';
import {
  createBossCloneMesh,
  createBossHitbox,
  createBossTargetCircle,
} from '../mechanisms/beckonMoonlight/bossCloneMesh.ts';
import { createArenaFloorTexture } from './arenaTexture.ts';
import type { GameContext } from '../gameContext.ts';

const WAYMARK_DEFS = [
  { label: 'A', color: '#cc2222', x: 0, z: -1, angle: -Math.PI / 2 },
  { label: 'B', color: '#cccc22', x: 1, z: 0, angle: 0 },
  { label: 'C', color: '#2222cc', x: 0, z: 1, angle: Math.PI / 2 },
  { label: 'D', color: '#8822aa', x: -1, z: 0, angle: Math.PI },
  { label: '1', color: '#cc2222', x: -0.7, z: -0.7, angle: (-Math.PI * 3) / 4 },
  { label: '2', color: '#cccc22', x: 0.7, z: -0.7, angle: -Math.PI / 4 },
  { label: '3', color: '#2222cc', x: 0.7, z: 0.7, angle: Math.PI / 4 },
  { label: '4', color: '#8822aa', x: -0.7, z: 0.7, angle: (Math.PI * 3) / 4 },
];

const BOSS_VIBRATE_DURATION = 0.28;
const BOSS_VIBRATE_AMPLITUDE = 0.15;

export class Arena {
  readonly fieldRadius = FIELD_RADIUS;
  readonly dangerZoneRadius = DANGER_ZONE_RADIUS;
  private waymarkSprites: THREE.Sprite[] = [];
  private safeHalfHighlight: THREE.Mesh | null = null;
  private centerBoss!: THREE.Group;

  constructor(
    private scene: THREE.Scene,
    private gameContext: GameContext,
  ) {
    this.createFloor();
    this.createEdgeGlow();
    this.createWaymarks();
    this.createCenterBoss();
  }

  getCenterBoss(): THREE.Group {
    return this.centerBoss;
  }

  private createFloor() {
    const texture = createArenaFloorTexture();
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(this.fieldRadius, 96),
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.82,
        metalness: 0.08,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  private createEdgeGlow() {
    const innerGlow = new THREE.Mesh(
      new THREE.RingGeometry(this.dangerZoneRadius - 0.05, this.dangerZoneRadius + 0.05, 96),
      new THREE.MeshBasicMaterial({
        color: 0x55ddff,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    innerGlow.rotation.x = -Math.PI / 2;
    innerGlow.position.y = 0.03;
    this.scene.add(innerGlow);

    const outerGlow = new THREE.Mesh(
      new THREE.RingGeometry(this.fieldRadius - 0.12, this.fieldRadius + 0.02, 96),
      new THREE.MeshBasicMaterial({
        color: 0x66eeff,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      }),
    );
    outerGlow.rotation.x = -Math.PI / 2;
    outerGlow.position.y = 0.04;
    this.scene.add(outerGlow);
  }

  private createWaymarks() {
    const markRadius = this.dangerZoneRadius + DANGER_ZONE_WIDTH * 0.4;
    for (const def of WAYMARK_DEFS) {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, 64, 64);

      ctx.beginPath();
      ctx.arc(32, 32, 26, 0, Math.PI * 2);
      ctx.fillStyle = def.color;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0a0a20';
      ctx.stroke();

      const labelColor = def.label === 'B' || def.label === '2' ? '#000' : '#fff';
      ctx.font = 'bold 28px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0a0a20';
      ctx.strokeText(def.label, 32, 34);
      ctx.fillStyle = labelColor;
      ctx.fillText(def.label, 32, 34);

      const texture = new THREE.CanvasTexture(canvas);
      texture.premultiplyAlpha = true;
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
          alphaTest: 0.05,
        }),
      );
      const len = Math.sqrt(def.x * def.x + def.z * def.z);
      sprite.position.set((def.x / len) * markRadius, 0.5, (def.z / len) * markRadius);
      sprite.scale.set(1.2, 1.2, 1);
      sprite.renderOrder = 5;
      this.scene.add(sprite);
      this.waymarkSprites.push(sprite);
    }
  }

  private createCenterBoss() {
    this.centerBoss = createBossCloneMesh('right');
    this.centerBoss.add(createBossHitbox());
    this.centerBoss.add(createBossTargetCircle());
    this.centerBoss.userData.isVibrating = false;
    this.centerBoss.userData.vibratingElapsedTime = 0;
    this.centerBoss.userData.vibratingBase = this.centerBoss.position.clone();
    this.scene.add(this.centerBoss);
  }

  showSafeHalfHighlight(safeNormal: THREE.Vector3) {
    this.hideSafeHalfHighlight();
    const geometry = new THREE.CircleGeometry(this.fieldRadius, 64, 0, Math.PI);
    const material = new THREE.MeshBasicMaterial({
      color: 0x44ff88,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.safeHalfHighlight = new THREE.Mesh(geometry, material);
    this.safeHalfHighlight.rotation.x = -Math.PI / 2;
    const angle = Math.atan2(safeNormal.x, safeNormal.z);
    this.safeHalfHighlight.rotation.z = angle - Math.PI / 2;
    this.safeHalfHighlight.position.y = 0.04;
    this.scene.add(this.safeHalfHighlight);
  }

  hideSafeHalfHighlight() {
    if (this.safeHalfHighlight) {
      this.scene.remove(this.safeHalfHighlight);
      this.safeHalfHighlight.geometry.dispose();
      (this.safeHalfHighlight.material as THREE.Material).dispose();
      this.safeHalfHighlight = null;
    }
  }

  vibrateBoss() {
    this.centerBoss.userData.isVibrating = true;
    this.centerBoss.userData.vibratingElapsedTime = 0;
  }

  update(deltaTime: number) {
    this.updateWaymarks();
    this.updateVibratingBoss(deltaTime);
  }

  updateWaymarks() {
    for (const sprite of this.waymarkSprites) {
      sprite.lookAt(this.gameContext.camera.position);
    }
  }

  updateVibratingBoss(deltaTime: number) {
    if (!this.centerBoss.userData.isVibrating) {
      return;
    }
    this.centerBoss.userData.vibratingElapsedTime += deltaTime;
    const t = Math.min(this.centerBoss.userData.vibratingElapsedTime / BOSS_VIBRATE_DURATION, 1);
    const decay = 1 - t;
    const amp = BOSS_VIBRATE_AMPLITUDE * decay;
    const phase = t * Math.PI * 6;

    this.centerBoss.position.x =
      this.centerBoss.userData.vibratingBase.x + Math.sin(phase * 1.7) * amp;
    this.centerBoss.position.z =
      this.centerBoss.userData.vibratingBase.z + Math.cos(phase * 2.1) * amp;
    this.centerBoss.position.y = this.centerBoss.userData.vibratingBase.y;

    if (t >= 1) {
      this.centerBoss.userData.isVibrating = false;
      this.centerBoss.userData.vibratingElapsedTime = 0;
      this.centerBoss.position.copy(this.centerBoss.userData.vibratingBase);
    }
  }
}

export function createPinkCircleMark(): THREE.Mesh {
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

const STACK_MARK_COLOR = 0xffcc00;
const STACK_RING_INNER = 3.4;
const STACK_RING_OUTER = 3.85;
const STACK_ARROW_RADIUS = 4.2;
const STACK_TAIL_OFFSETS = [1.2, 2.4, 3.6];
const STACK_TAIL_COLORS = [0xffff88, 0xffcc44, 0xff8800];
const STACK_TAIL_OPACITIES = [0.55, 0.35, 0.2];
const STACK_TAIL_SCALES = [0.75, 0.55, 0.4];

function createGlowMaterial(color: number, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function createArrowMesh(color = STACK_MARK_COLOR, opacity = 0.85, scale = 1): THREE.Mesh {
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 2.0 * scale);
  arrowShape.lineTo(-1.0 * scale, 0);
  arrowShape.lineTo(1.0 * scale, 0);
  arrowShape.lineTo(0, 2.0 * scale);

  return new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), createGlowMaterial(color, opacity));
}

function addGroundArrowWithTails(
  group: THREE.Group,
  x: number,
  z: number,
  ry: number,
  materials: THREE.MeshBasicMaterial[],
  animatedMeshes: THREE.Mesh[],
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
      STACK_TAIL_SCALES[i],
    );
    tail.rotation.x = -Math.PI / 2;
    tail.rotation.z = ry;
    tail.position.set(x + outwardX * offset, 0.15 - i * 0.02, z + outwardZ * offset);
    group.add(tail);
    materials.push(tail.material as THREE.MeshBasicMaterial);
    animatedMeshes.push(tail);
  }
}

export function createStackMark(): THREE.Group {
  const group = new THREE.Group();
  const materials: THREE.MeshBasicMaterial[] = [];
  const animatedMeshes: THREE.Mesh[] = [];

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(STACK_RING_INNER, STACK_RING_OUTER, 64),
    createGlowMaterial(0xffffcc, 0.75),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.12;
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

  const pillarHeight = 4.2;
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.12, pillarHeight, 8),
    createGlowMaterial(0xffaa33, 0.45),
  );
  pillar.position.y = pillarHeight / 2 + 0.2;
  group.add(pillar);
  materials.push(pillar.material as THREE.MeshBasicMaterial);

  for (const y of [3.2, 4.6]) {
    const chevron = createArrowMesh(0xffff88, 0.85, 0.7);
    chevron.rotation.x = Math.PI;
    chevron.position.set(0, y, 0);
    group.add(chevron);
    materials.push(chevron.material as THREE.MeshBasicMaterial);
    animatedMeshes.push(chevron);
  }

  const downArrow = createArrowMesh(0xffffaa, 0.95);
  downArrow.rotation.x = Math.PI;
  downArrow.position.set(0, 5.2, 0);
  group.add(downArrow);
  materials.push(downArrow.material as THREE.MeshBasicMaterial);
  animatedMeshes.push(downArrow);

  group.userData.isStackMark = true;
  group.userData.materials = materials;
  group.userData.baseOpacities = materials.map(m => m.opacity);
  group.userData.animatedMeshes = animatedMeshes;
  group.userData.baseScales = animatedMeshes.map(m => m.scale.clone());
  group.userData.downArrow = downArrow;

  return group;
}

export { CARDINAL_POSITIONS };
