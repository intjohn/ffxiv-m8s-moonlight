import * as THREE from 'three';
import {
  GROUND_MARK_HEIGHT,
  MAX_HP,
  PC_JUMP_GRAVITY,
  PC_JUMP_SPEED,
  type MarkType,
} from '@/constants';
import { gTimer } from '@/gTimer';
import { useGameStore } from '@/store/gameStore';
import { type PartyRoleName, PARTY_ROLES } from '@/party/partyRole';
import type { GameContext } from '@/gameContext';
import { gameEventSystem } from '@/events/gameEventSystem';
import { disposeObject } from '@/utils/disposeObject';
import { EffectCarrier } from '@/types/effectCarrier';
import { TetherTarget } from '@/types/tetherTarget';

export interface CharacterPosition {
  x: number;
  y: number;
  z: number;
}

const BASE_MOVE_SPEED_FACTOR = 1;

const BODY_HEIGHT = 1;

const LEG_SWING_MAX_AMP = 0.45;
const LEG_PHASE_PER_MOVE = 0.6;
const LEG_TURN_TO_MOVE = 0.8;
const LEG_MOTION_EPS = 1e-4;
const LEG_TELEPORT_EPS = 0.5;
const LEG_AMP_LERP = 0.18;

/** One full windmill cycle (down → back → up → front → down). */
const ARM_CYCLE_TIME = 0.2;
const ARM_SKILL_CYCLES = 2;
/** Left arm starts when the right arm reaches the top (half cycle). */
const ARM_LEFT_START_TIME = ARM_CYCLE_TIME / 2;
const ARM_TWO_CYCLES_RAD = Math.PI * 2 * ARM_SKILL_CYCLES;

const HEAD_EFFECT_HEIGHT = 4.5;

function shortestAngleDelta(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

type KnockbackState = {
  direction: THREE.Vector3;
  distance: number;
  speed: number;
};

export class Character implements EffectCarrier, TetherTarget {
  private group: THREE.Group;
  private bodyGroup: THREE.Group;
  private bodyMesh!: THREE.Mesh;
  private bodyFacingGroup: THREE.Group;
  private groundGroup: THREE.Group;
  private leftLegPivot: THREE.Group;
  private rightLegPivot: THREE.Group;
  private leftArmPivot: THREE.Group;
  private rightArmPivot: THREE.Group;
  private role: PartyRoleName;
  private hp: number;
  private isDown: boolean;
  private markType: MarkType;
  private labelSprite: THREE.Sprite | null = null;
  private hpBarSprite: THREE.Sprite | null = null;
  private hpBarCanvas: HTMLCanvasElement | null = null;
  private hpBarTexture: THREE.CanvasTexture | null = null;
  private currentX = 0;
  private currentZ = 0;
  private prevX = 0;
  private prevZ = 0;
  private prevYaw = 0;
  private walkPhase = 0;
  private swingAmp = 0;
  private animInitialized = false;
  private skillSwingStartedAt = 0;
  private skillSwingActive = false;
  private jumping = false;
  private knockbackState: KnockbackState | null = null;
  private jumpVy = 0;
  private airVx = 0;
  private airVz = 0;
  private moveSpeedFactor = BASE_MOVE_SPEED_FACTOR;
  private groundEffects: THREE.Group;
  private headEffects: THREE.Group;

  private knockbackDisabled = false;

  private movingTarget: THREE.Vector3 | null = null;

  private cleanUpSkillCastListener = () => {};

  constructor(
    role: PartyRoleName,
    initialPosition: CharacterPosition,
    private gameContext: GameContext,
    private isPlayer: boolean = false,
  ) {
    this.group = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.bodyFacingGroup = new THREE.Group();
    this.groundGroup = new THREE.Group();
    this.groundEffects = new THREE.Group();
    this.headEffects = new THREE.Group();
    this.leftLegPivot = new THREE.Group();
    this.rightLegPivot = new THREE.Group();
    this.leftArmPivot = new THREE.Group();
    this.rightArmPivot = new THREE.Group();
    this.bodyFacingGroup.add(this.bodyGroup);
    this.group.add(this.bodyFacingGroup);
    this.group.add(this.groundGroup);
    this.group.add(this.groundEffects);
    this.group.add(this.headEffects);
    this.role = role;
    this.hp = MAX_HP;
    this.isDown = false;
    this.markType = null;
    this.createMesh(PARTY_ROLES[role].color, initialPosition);
    this.createLabel();
    this.createHpBar();

    this.groundEffects.position.y = GROUND_MARK_HEIGHT;
    this.headEffects.position.y = HEAD_EFFECT_HEIGHT;

    this.currentX = initialPosition.x;
    this.currentZ = initialPosition.z;

    if (isPlayer) {
      this.cleanUpSkillCastListener = gameEventSystem.on('skillCast', () => {
        if (!this.isDown) {
          this.playSkillSwing();
        }
      });
    }
  }

  destroy() {
    this.cleanUpSkillCastListener();
    disposeObject(this.group);
  }

  private createMesh(color: number, position: CharacterPosition) {
    const bodyGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
    const bodyMaterial = new THREE.MeshLambertMaterial({ color });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = BODY_HEIGHT;
    body.castShadow = true;
    body.receiveShadow = true;
    this.bodyMesh = body;
    this.bodyGroup.add(body);

    const headGeometry = new THREE.SphereGeometry(0.5, 8, 6);
    const headMaterial = new THREE.MeshLambertMaterial({ color });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.75;
    head.castShadow = true;
    this.bodyGroup.add(head);

    const limbMat = new THREE.MeshLambertMaterial({ color });
    const legPivots = [
      { pivot: this.leftLegPivot, x: -0.35 },
      { pivot: this.rightLegPivot, x: 0.35 },
    ];
    for (const { pivot, x } of legPivots) {
      pivot.position.set(x, 0.5, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6), limbMat);
      leg.position.y = -0.25;
      leg.castShadow = true;
      pivot.add(leg);
      this.bodyGroup.add(pivot);
    }

    const armPivots = [
      { pivot: this.leftArmPivot, x: -0.55 },
      { pivot: this.rightArmPivot, x: 0.55 },
    ];
    for (const { pivot, x } of armPivots) {
      pivot.position.set(x, 1.35, 0);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.55, 6), limbMat);
      arm.position.y = -0.275;
      arm.castShadow = true;
      pivot.add(arm);
      this.bodyGroup.add(pivot);
    }

    const { x, y, z } = position;
    this.group.position.set(x, y, z);
  }

  private resetArmPose() {
    this.skillSwingActive = false;
    this.skillSwingStartedAt = 0;
    this.leftArmPivot.rotation.x = 0;
    this.rightArmPivot.rotation.x = 0;
  }

  private resetLocomotionPose() {
    this.prevX = this.group.position.x;
    this.prevZ = this.group.position.z;
    this.prevYaw = this.bodyFacingGroup.rotation.y;
    this.walkPhase = 0;
    this.swingAmp = 0;
    this.leftLegPivot.rotation.x = 0;
    this.rightLegPivot.rotation.x = 0;
    this.animInitialized = true;
  }

  playSkillSwing() {
    if (this.isDown) return;
    this.skillSwingActive = true;
    this.skillSwingStartedAt = gTimer.getElapsed();
  }

  private updateSkillSwing() {
    if (!this.skillSwingActive) return;

    const elapsed = gTimer.getElapsed() - this.skillSwingStartedAt;
    const radPerSec = (Math.PI * 2) / ARM_CYCLE_TIME;

    // Positive X: down → back → up → front → down
    const rightAngle = Math.min(elapsed * radPerSec, ARM_TWO_CYCLES_RAD);
    this.rightArmPivot.rotation.x = rightAngle >= ARM_TWO_CYCLES_RAD ? 0 : rightAngle;

    const leftElapsed = elapsed - ARM_LEFT_START_TIME;
    if (leftElapsed <= 0) {
      this.leftArmPivot.rotation.x = 0;
    } else {
      const leftAngle = Math.min(leftElapsed * radPerSec, ARM_TWO_CYCLES_RAD);
      this.leftArmPivot.rotation.x = leftAngle >= ARM_TWO_CYCLES_RAD ? 0 : leftAngle;
    }

    // Right finishes first; left finishes half a cycle later
    if (elapsed >= ARM_CYCLE_TIME * ARM_SKILL_CYCLES + ARM_LEFT_START_TIME) {
      this.resetArmPose();
    }
  }

  updateAnimation(alpha: number) {
    if (this.isDown) {
      this.leftLegPivot.rotation.x = 0;
      this.rightLegPivot.rotation.x = 0;
      this.resetArmPose();
      this.swingAmp = 0;
      this.group.position.x = this.currentX;
      this.group.position.z = this.currentZ;
      this.prevX = this.group.position.x;
      this.prevZ = this.group.position.z;
      this.prevYaw = this.bodyFacingGroup.rotation.y;
      return;
    }

    this.group.position.x = this.currentX * alpha + this.prevX * (1 - alpha);
    this.group.position.z = this.currentZ * alpha + this.prevZ * (1 - alpha);

    this.updateSkillSwing();

    if (!this.animInitialized) {
      this.resetLocomotionPose();
      return;
    }

    // const yaw = this.group.rotation.y;
    const yaw = this.bodyFacingGroup.rotation.y;
    const dx = this.currentX - this.prevX;
    const dz = this.currentZ - this.prevZ;
    const moveSpeed = Math.hypot(dx, dz);
    const turnSpeed = Math.abs(shortestAngleDelta(this.prevYaw, yaw));

    this.prevYaw = yaw;

    if (moveSpeed > LEG_TELEPORT_EPS) {
      this.resetLocomotionPose();
      return;
    }

    const activity = moveSpeed + turnSpeed * LEG_TURN_TO_MOVE;
    const active = activity > LEG_MOTION_EPS;
    const targetAmp = active ? LEG_SWING_MAX_AMP : 0;
    this.swingAmp += (targetAmp - this.swingAmp) * LEG_AMP_LERP;

    if (active) {
      this.walkPhase += LEG_PHASE_PER_MOVE;
    }

    if (this.swingAmp < 0.001) {
      this.swingAmp = 0;
      this.leftLegPivot.rotation.x = 0;
      this.rightLegPivot.rotation.x = 0;
      return;
    }

    this.leftLegPivot.rotation.x = Math.sin(this.walkPhase) * this.swingAmp;
    this.rightLegPivot.rotation.x = Math.sin(this.walkPhase + Math.PI) * this.swingAmp;
  }

  private createLabel() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0a0a20';
    ctx.strokeText(this.role, 64, 34);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.role, 64, 34);

    const texture = new THREE.CanvasTexture(canvas);
    texture.premultiplyAlpha = true;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.05,
    });
    this.labelSprite = new THREE.Sprite(material);
    this.labelSprite.position.y = 2.8;
    this.labelSprite.scale.set(1.5, 0.75, 1);
    this.labelSprite.renderOrder = 10;
    this.group.add(this.labelSprite);
  }

  private createHpBar() {
    this.hpBarCanvas = document.createElement('canvas');
    this.hpBarCanvas.width = 64;
    this.hpBarCanvas.height = 8;
    this.updateHpBarCanvas();

    this.hpBarTexture = new THREE.CanvasTexture(this.hpBarCanvas);
    this.hpBarTexture.premultiplyAlpha = true;
    const material = new THREE.SpriteMaterial({
      map: this.hpBarTexture,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.05,
    });
    this.hpBarSprite = new THREE.Sprite(material);
    this.hpBarSprite.position.y = 3.2;
    this.hpBarSprite.scale.set(1.2, 0.15, 1);
    this.hpBarSprite.visible = false;
    this.hpBarSprite.renderOrder = 11;
    this.group.add(this.hpBarSprite);
  }

  private updateHpBarCanvas() {
    if (!this.hpBarCanvas) return;
    const ctx = this.hpBarCanvas.getContext('2d')!;
    const w = this.hpBarCanvas.width;
    const h = this.hpBarCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Thin translucent track — avoid a solid dark plate behind the nameplate
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 2, w, h - 4);

    const fillWidth = (this.hp / MAX_HP) * w;
    if (fillWidth > 0) {
      ctx.fillStyle = '#3ce05a';
      ctx.fillRect(0, 1, fillWidth, h - 2);
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 1.5, w - 1, h - 3);
  }

  private updateHpVisual() {
    if (!this.hpBarSprite || !this.hpBarTexture) return;

    if (this.hp >= MAX_HP) {
      this.hpBarSprite.visible = false;
      return;
    }

    this.hpBarSprite.visible = true;
    this.updateHpBarCanvas();
    this.hpBarTexture.needsUpdate = true;
  }

  getGroup(): THREE.Group {
    return this.group;
  }

  getPosition(): THREE.Vector3 {
    return this.group.position.clone();
    // return new THREE.Vector3(this.currentX, this.group.position.y, this.currentZ);
  }

  getRotation(): number {
    // return this.group.rotation.y;
    return this.bodyFacingGroup.rotation.y;
  }

  getRole(): PartyRoleName {
    return this.role;
  }

  getHp(): number {
    return this.hp;
  }

  getIsDown(): boolean {
    return this.isDown;
  }

  isJumping(): boolean {
    return this.jumping;
  }

  isGrounded(): boolean {
    return !this.jumping && this.group.position.y <= 0;
  }

  getMarkType(): MarkType {
    return this.markType;
  }

  setMarkType(mark: MarkType) {
    this.markType = mark;
  }

  addEffect(effect: THREE.Object3D) {
    this.groundGroup.add(effect);
    effect.position.y = 0.1;
  }

  addBodyEffect(effect: THREE.Object3D) {
    this.bodyFacingGroup.add(effect);
    effect.position.y = 0.1;
  }

  removeEffect(effect: THREE.Object3D) {
    this.groundGroup.remove(effect);
  }

  addToScene(scene: THREE.Scene) {
    if (!scene.children.includes(this.group)) {
      scene.add(this.group);
    }
  }

  rotate(delta: number) {
    if (this.isDown) return;
    // this.group.rotation.y += delta;
    this.bodyFacingGroup.rotation.y += delta;
  }

  rotateTo(target: number) {
    // this.group.rotation.y = target;
    this.bodyFacingGroup.rotation.y = target;
  }

  placeAt(position: THREE.Vector3, rotation?: number) {
    this.clearJumpState();
    this.group.position.set(position.x, position.y, position.z);
    this.currentX = position.x;
    this.currentZ = position.z;
    this.prevX = position.x;
    this.prevZ = position.z;
    if (rotation !== undefined) {
      // this.group.rotation.y = rotation;
      this.bodyFacingGroup.rotation.y = rotation;
    }
    this.resetLocomotionPose();
  }

  /** Start a jump with frozen world-space XZ velocity. Returns false if already airborne or down. */
  tryJump(airVx: number, airVz: number): boolean {
    if (this.isDown || this.jumping) return false;
    this.jumping = true;
    this.jumpVy = PC_JUMP_SPEED;
    this.airVx = airVx * this.moveSpeedFactor;
    this.airVz = airVz * this.moveSpeedFactor;
    return true;
  }

  /** Apply frozen air XZ velocity and gravity. No-op when grounded. */
  updateJump() {
    if (!this.jumping || this.isDown) return;

    if (!this.knockbackState) {
      this.group.position.x += this.airVx;
      this.group.position.z += this.airVz;
    }
    this.group.position.y += this.jumpVy;
    this.jumpVy -= PC_JUMP_GRAVITY;

    if (this.group.position.y <= 0) {
      this.group.position.y = 0;
      this.clearJumpState();
    }
  }

  update(dt: number) {
    this.prevX = this.currentX;
    this.prevZ = this.currentZ;

    if (this.isDown) return;

    if (this.knockbackState) {
      const dist = this.knockbackState.speed * dt;
      this.currentX += this.knockbackState.direction.x * dist;
      this.currentZ += this.knockbackState.direction.z * dist;
      this.knockbackState.distance -= dist;
      if (this.knockbackState.distance <= 0) {
        this.knockbackState = null;
      }
      return;
    }

    if (this.movingTarget) {
      const dx = this.movingTarget.x - this.currentX;
      const dz = this.movingTarget.z - this.currentZ;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < 0.15) {
        this.movingTarget = null;
      }
      this.currentX += dx * dt;
      this.currentZ += dz * dt;
    }

    this.currentX += this.airVx;
    this.currentZ += this.airVz;

    if (this.jumping) {
      this.group.position.y += this.jumpVy;
      this.jumpVy -= PC_JUMP_GRAVITY;

      if (this.group.position.y <= 0) {
        this.group.position.y = 0;
        this.clearJumpState();
      }
    } else {
      this.airVx = 0;
      this.airVz = 0;
    }
  }

  private clearJumpState() {
    this.jumping = false;
    this.jumpVy = 0;
    this.airVx = 0;
    this.airVz = 0;
  }

  move(forward: number, right: number) {
    if (this.isDown) return;
    if (forward) {
      // this.group.position.x += Math.sin(this.group.rotation.y) * forward;
      // this.group.position.z += Math.cos(this.group.rotation.y) * forward;
      this.group.position.x += Math.sin(this.bodyFacingGroup.rotation.y) * forward;
      this.group.position.z += Math.cos(this.bodyFacingGroup.rotation.y) * forward;
    }
    if (right) {
      // this.group.position.x -= Math.cos(this.group.rotation.y) * right;
      // this.group.position.z += Math.sin(this.group.rotation.y) * right;
      this.group.position.x -= Math.cos(this.bodyFacingGroup.rotation.y) * right;
      this.group.position.z += Math.sin(this.bodyFacingGroup.rotation.y) * right;
    }
  }

  moveGlobal(dx: number, dz: number) {
    if (this.isDown || this.jumping) return;
    this.airVx = dx * this.moveSpeedFactor;
    this.airVz = dz * this.moveSpeedFactor;
  }

  moveToward(target: THREE.Vector3, speed: number): boolean {
    if (this.isDown) return true;
    if (this.knockbackState) return false;
    const dx = target.x - this.currentX;
    const dz = target.z - this.currentZ;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 0.15) {
      this.moveGlobal(dx, dz);
      return true;
    }
    // this.group.rotation.y = Math.atan2(dx, dz);
    this.bodyFacingGroup.rotation.y = Math.atan2(dx, dz);
    this.moveGlobal((dx / dist) * speed, (dz / dist) * speed);
    return false;
  }

  faceTo(targetPosition: THREE.Vector3) {
    this.group.lookAt(targetPosition.x, 0, targetPosition.z);
  }

  showDamageNumber(amount: number) {
    this.gameContext.floatingCombatTextManager?.playFloatingCombatText(
      this.group,
      amount,
      'damage',
    );
  }

  takeDamage(amount: number) {
    if (this.isDown) return;
    const before = this.hp;
    this.hp = Math.max(0, this.hp - amount);
    const delta = before - this.hp;
    this.updateHpVisual();
    if (delta > 0) {
      this.gameContext.floatingCombatTextManager?.playFloatingCombatText(
        this.group,
        delta,
        'damage',
      );
    }
    gameEventSystem.emit('updatePartyHp', this.role, this.hp);
    if (this.hp <= 0) {
      this.knockDown();
    }
  }

  heal(amount: number) {
    if (this.isDown) return;
    const before = this.hp;
    this.hp = Math.min(MAX_HP, this.hp + amount);
    const delta = this.hp - before;
    this.updateHpVisual();
    if (delta > 0) {
      this.gameContext.floatingCombatTextManager?.playFloatingCombatText(this.group, delta, 'heal');
    }
    gameEventSystem.emit('updatePartyHp', this.role, this.hp);
  }

  knockDown() {
    this.isDown = true;
    this.hp = 0;
    this.clearJumpState();
    this.updateHpVisual();
    this.bodyGroup.rotation.z = Math.PI / 2;
    this.group.position.y = 0.3;
    if (this.labelSprite) this.labelSprite.position.y = 1.2;
    if (this.hpBarSprite) this.hpBarSprite.position.y = 1.5;
    this.resetLocomotionPose();
    this.resetArmPose();

    if (this.isPlayer) {
      useGameStore.getState().setPlayerDown(true);
    }
  }

  isInDangerZone(dangerRadius: number): boolean {
    const dist = Math.sqrt(this.group.position.x ** 2 + this.group.position.z ** 2);
    return dist >= dangerRadius;
  }

  getMoveSpeedFactor(): number {
    return this.moveSpeedFactor;
  }

  setMoveSpeedFactor(factor: number) {
    this.moveSpeedFactor = factor;
  }

  setKnockbackDisabled(disabled: boolean) {
    this.knockbackDisabled = disabled;
  }

  addGroundEffect(effect: THREE.Object3D) {
    this.groundEffects.add(effect);
  }

  removeGroundEffect(effect: THREE.Object3D) {
    this.groundEffects.remove(effect);
  }

  addHeadEffect(effect: THREE.Object3D) {
    this.headEffects.add(effect);
  }

  removeHeadEffect(effect: THREE.Object3D) {
    this.headEffects.remove(effect);
  }

  getIsPlayer(): boolean {
    return this.isPlayer;
  }

  getTetherPosition(): THREE.Vector3 {
    const pos = new THREE.Vector3();
    this.bodyMesh.getWorldPosition(pos);
    return pos;
  }

  knockBack(from: THREE.Vector3, distance: number, speed: number) {
    if (this.knockbackDisabled) return;
    this.knockbackState = {
      direction: from.clone().sub(this.group.position).normalize().negate(),
      distance,
      speed,
    };
  }

  isKnockingBack(): boolean {
    return !!this.knockbackState;
  }
}
