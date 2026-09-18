import * as THREE from 'three';
import {
  CARDINAL_POSITIONS,
  DANGER_ZONE_RADIUS,
  DANGER_ZONE_WIDTH,
  FIELD_RADIUS,
} from '../constants.ts';
import {
  createBossCloneMesh,
  createBossHitbox,
  createBossTargetCircle,
} from '../mechanisms/beckonMoonlight/bossCloneMesh.ts';
import { createArenaFloorTexture } from './arenaTexture.ts';
import type { GameContext } from '../gameContext.ts';
import { Character } from '@/character/character.ts';
import { gameEventSystem } from '@/events/gameEventSystem.ts';
import { FaultBase, faultManager } from '@/faults/faultManager.ts';
import { TFunction } from 'i18next';

export const ARENA_RADIUS = FIELD_RADIUS;
export const ARENA_DEADZONE_RADIUS = DANGER_ZONE_RADIUS;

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

const getPrefix = (key: string) => `summary:faults.${key}`;

class DeadZoneFault extends FaultBase {
  constructor() {
    super('deadZone');
  }
}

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
    faultManager.registerFaultParser(this.parseDeadZoneFaults.bind(this));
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

  applyDeadZone(characters: Character[]): void {
    for (const c of characters) {
      if (!c.getIsDown() && c.isInDangerZone(DANGER_ZONE_RADIUS)) {
        c.knockDown();
        c.showDamageNumber(Number.MAX_VALUE);
        gameEventSystem.emit('updatePartyHp', c.getRole(), c.getHp());
        if (c.getIsPlayer()) {
          faultManager.addFault(new DeadZoneFault());
        }
      }
    }
  }

  parseDeadZoneFaults(t: TFunction, f: FaultBase): string | null {
    if (f instanceof DeadZoneFault) {
      return t(getPrefix('deadzone'));
    }
    return null;
  }

  getFieldRadius(): number {
    return this.fieldRadius;
  }

  getDangerZoneRadius(): number {
    return this.dangerZoneRadius;
  }
}

export { CARDINAL_POSITIONS };
