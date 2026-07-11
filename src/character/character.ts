import * as THREE from 'three';
import {
  MAX_HP,
  PARTY_ROLES,
  type MarkType,
  type PartyRoleName,
} from '../constants.ts';

export interface CharacterPosition {
  x: number;
  y: number;
  z: number;
}

export class Character {
  private group: THREE.Group;
  private bodyGroup: THREE.Group;
  private groundGroup: THREE.Group;
  private role: PartyRoleName;
  private hp: number;
  private isDown: boolean;
  private markType: MarkType;
  private labelSprite: THREE.Sprite | null = null;
  private hpBarSprite: THREE.Sprite | null = null;
  private hpBarCanvas: HTMLCanvasElement | null = null;
  private hpBarTexture: THREE.CanvasTexture | null = null;

  constructor(role: PartyRoleName, initialPosition: CharacterPosition) {
    this.group = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.groundGroup = new THREE.Group();
    this.group.add(this.bodyGroup);
    this.group.add(this.groundGroup);
    this.role = role;
    this.hp = MAX_HP;
    this.isDown = false;
    this.markType = null;
    this.createMesh(PARTY_ROLES[role].color, initialPosition);
    this.createLabel();
    this.createHpBar();
  }

  private createMesh(color: number, position: CharacterPosition) {
    const bodyGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
    const bodyMaterial = new THREE.MeshLambertMaterial({ color });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1;
    body.castShadow = true;
    body.receiveShadow = true;
    this.bodyGroup.add(body);

    const headGeometry = new THREE.SphereGeometry(0.5, 8, 6);
    const headMaterial = new THREE.MeshLambertMaterial({ color });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.75;
    head.castShadow = true;
    this.bodyGroup.add(head);

    const legMat = new THREE.MeshLambertMaterial({ color });
    for (const x of [-0.35, 0.35]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6), legMat);
      leg.position.set(x, 0.25, 0);
      leg.castShadow = true;
      this.bodyGroup.add(leg);
    }

    const { x, y, z } = position;
    this.group.position.set(x, y, z);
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
  }

  getRotation(): number {
    return this.group.rotation.y;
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

  getMarkType(): MarkType {
    return this.markType;
  }

  setMarkType(mark: MarkType) {
    this.markType = mark;
  }

  addEffect(effect: THREE.Object3D) {
    this.groundGroup.add(effect);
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
    this.group.rotation.y += delta;
    console.log(this.group.rotation.y);
  }

  rotateTo(target: number) {
    this.group.rotation.y = target;
  }

  placeAt(position: THREE.Vector3, rotation?: number) {
    this.group.position.set(position.x, position.y, position.z);
    if (rotation !== undefined) {
      this.group.rotation.y = rotation;
    }
  }

  move(forward: number, right: number) {
    if (this.isDown) return;
    if (forward) {
      this.group.position.x += Math.sin(this.group.rotation.y) * forward;
      this.group.position.z += Math.cos(this.group.rotation.y) * forward;
    }
    if (right) {
      this.group.position.x -= Math.cos(this.group.rotation.y) * right;
      this.group.position.z += Math.sin(this.group.rotation.y) * right;
    }
  }

  moveToward(target: THREE.Vector3, speed: number): boolean {
    if (this.isDown) return true;
    const pos = this.group.position;
    const dx = target.x - pos.x;
    const dz = target.z - pos.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 0.15) {
      pos.x = target.x;
      pos.z = target.z;
      return true;
    }
    pos.x += (dx / dist) * speed;
    pos.z += (dz / dist) * speed;
    this.group.rotation.y = Math.atan2(dx, dz);
    return false;
  }

  faceTo(targetPosition: THREE.Vector3) {
    this.group.lookAt(targetPosition.x, 0, targetPosition.z);
  }

  takeDamage(amount: number) {
    if (this.isDown) return;
    this.hp = Math.max(0, this.hp - amount);
    this.updateHpVisual();
    if (this.hp <= 0) {
      this.knockDown();
    }
  }

  heal(amount: number) {
    if (this.isDown) return;
    this.hp = Math.min(MAX_HP, this.hp + amount);
    this.updateHpVisual();
  }

  knockDown() {
    this.isDown = true;
    this.hp = 0;
    this.updateHpVisual();
    this.bodyGroup.rotation.z = Math.PI / 2;
    this.group.position.y = 0.3;
    if (this.labelSprite) this.labelSprite.position.y = 1.2;
    if (this.hpBarSprite) this.hpBarSprite.position.y = 1.5;
  }

  isInDangerZone(dangerRadius: number): boolean {
    const dist = Math.sqrt(
      this.group.position.x ** 2 + this.group.position.z ** 2
    );
    return dist >= dangerRadius;
  }
}
