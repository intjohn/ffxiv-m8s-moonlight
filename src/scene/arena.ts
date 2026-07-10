import * as THREE from 'three';
import {
  CARDINAL_POSITIONS,
  DANGER_ZONE_RADIUS,
  DANGER_ZONE_WIDTH,
  FIELD_RADIUS,
} from '../constants.ts';
import { createArenaFloorTexture } from './arenaTexture.ts';

const WAYMARK_DEFS = [
  { label: 'A', color: '#cc2222', x: 0, z: -1, angle: -Math.PI / 2 },
  { label: 'B', color: '#cccc22', x: 1, z: 0, angle: 0 },
  { label: 'C', color: '#2222cc', x: 0, z: 1, angle: Math.PI / 2 },
  { label: 'D', color: '#8822aa', x: -1, z: 0, angle: Math.PI },
  { label: '1', color: '#cc2222', x: -0.7, z: -0.7, angle: -Math.PI * 3 / 4 },
  { label: '2', color: '#cccc22', x: 0.7, z: -0.7, angle: -Math.PI / 4 },
  { label: '3', color: '#2222cc', x: 0.7, z: 0.7, angle: Math.PI / 4 },
  { label: '4', color: '#8822aa', x: -0.7, z: 0.7, angle: Math.PI * 3 / 4 },
];

export class Arena {
  readonly fieldRadius = FIELD_RADIUS;
  readonly dangerZoneRadius = DANGER_ZONE_RADIUS;
  private waymarkSprites: THREE.Sprite[] = [];
  private safeHalfHighlight: THREE.Mesh | null = null;

  constructor(private scene: THREE.Scene) {
    this.createFloor();
    this.createEdgeGlow();
    this.createWaymarks();
    this.createCenterBoss();
  }

  private createFloor() {
    const texture = createArenaFloorTexture();
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(this.fieldRadius, 96),
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.82,
        metalness: 0.08,
        transparent: true,
      })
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
      })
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
      })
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
      ctx.beginPath();
      ctx.arc(32, 32, 28, 0, Math.PI * 2);
      ctx.fillStyle = def.color;
      ctx.fill();
      ctx.fillStyle = def.label === 'B' || def.label === '2' ? '#000' : '#fff';
      ctx.font = 'bold 28px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.label, 32, 34);

      const texture = new THREE.CanvasTexture(canvas);
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: texture, transparent: true })
      );
      const len = Math.sqrt(def.x * def.x + def.z * def.z);
      sprite.position.set(
        (def.x / len) * markRadius,
        0.5,
        (def.z / len) * markRadius
      );
      sprite.scale.set(1.2, 1.2, 1);
      this.scene.add(sprite);
      this.waymarkSprites.push(sprite);
    }
  }

  private createCenterBoss() {
    const boss = new THREE.Group();
    const emblem = new THREE.Mesh(
      new THREE.ConeGeometry(1.5, 2, 4),
      new THREE.MeshLambertMaterial({ color: 0xccaa22 })
    );
    emblem.position.y = 1;
    emblem.rotation.y = Math.PI / 4;
    boss.add(emblem);
    this.scene.add(boss);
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

  updateWaymarks(camera: THREE.Camera) {
    for (const sprite of this.waymarkSprites) {
      sprite.lookAt(camera.position);
    }
  }
}

export function createPinkCircleMark(): THREE.Mesh {
  const geometry = new THREE.RingGeometry(PINK_INNER, PINK_OUTER, 32);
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

const PINK_INNER = 2.5;
const PINK_OUTER = 3.2;

export function createStackMark(): THREE.Group {
  const group = new THREE.Group();
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.8);
  arrowShape.lineTo(-0.4, 0);
  arrowShape.lineTo(0.4, 0);
  arrowShape.lineTo(0, 0.8);

  const directions = [
    { x: 0, z: -1.5, ry: 0 },
    { x: 0, z: 1.5, ry: Math.PI },
    { x: 1.5, z: 0, ry: Math.PI / 2 },
    { x: -1.5, z: 0, ry: -Math.PI / 2 },
  ];

  for (const dir of directions) {
    const arrow = new THREE.Mesh(
      new THREE.ShapeGeometry(arrowShape),
      new THREE.MeshBasicMaterial({ color: 0xffdd00, side: THREE.DoubleSide })
    );
    arrow.rotation.x = -Math.PI / 2;
    arrow.rotation.z = dir.ry;
    arrow.position.set(dir.x, 0.15, dir.z);
    group.add(arrow);
  }
  return group;
}

export { CARDINAL_POSITIONS };
