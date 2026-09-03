import * as THREE from 'three';
import { FLOATING_COMBAT_TEXT_DURATION } from '../mechanisms/beckonMoonlight/timing.ts';
import { disposeObject } from '@/utils/disposeObject';

export type FloatingCombatKind =
  'damage' | 'heal' | 'score' | 'bonus' | 'gainState' | 'removeState';

const DEFAULT_SPRITE_POOL_SIZE = 10;

const START_Y = 3.5;
const RISE = 1.2;
const DAMAGE_COLOR = '#ff3b3b';
const HEAL_COLOR = '#3ce05a';
const SCORE_COLOR = '#efefef';
const BONUS_COLOR = '#ffd24a';

function formatAmount(amount: number | string, kind: FloatingCombatKind): string {
  if (kind === 'heal' || kind === 'gainState') return `+${amount}`;
  else if (kind === 'damage' || kind === 'removeState') return `-${amount}`;
  return `${amount}`;
}

function colorForKind(kind: FloatingCombatKind): string {
  if (kind === 'heal') return HEAL_COLOR;
  if (kind === 'score' || kind === 'gainState' || kind === 'removeState') return SCORE_COLOR;
  if (kind === 'bonus') return BONUS_COLOR;
  return DAMAGE_COLOR;
}

function createNumberSprite(text: string, color: string): THREE.Sprite {
  const isMax = text.includes('e+');
  const canvas = document.createElement('canvas');
  canvas.width = isMax ? 512 : 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = isMax ? 'bold 28px Arial' : 'bold 40px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#0a0a20';
  ctx.strokeText(text, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = color;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.premultiplyAlpha = true;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.05,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(isMax ? 3.2 : 1.8, isMax ? 0.5 : 0.55, 1);
  sprite.renderOrder = 12;
  sprite.userData = {
    canvas,
    ctx,
    texture,
    deltaTime: 0,
  };
  return sprite;
}

function updateSpriteText(sprite: THREE.Sprite, text: string, kind: FloatingCombatKind): void {
  const { ctx, canvas, texture } = sprite.userData;
  const isMax = text.includes('e+');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = isMax ? 'bold 28px Arial' : 'bold 40px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#0a0a20';
  ctx.strokeText(text, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = colorForKind(kind);
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  texture.needsUpdate = true;
}

export class FloatingCombatTextManager {
  private spritePool: THREE.Sprite[] = [];
  private activeSprites: THREE.Sprite[] = [];

  constructor() {
    for (let i = 0; i < DEFAULT_SPRITE_POOL_SIZE; i++) {
      const sprite = createNumberSprite('', '');
      sprite.visible = false;
      this.spritePool.push(sprite);
    }
  }

  playFloatingCombatText(
    parent: THREE.Object3D,
    amount: number | string,
    kind: FloatingCombatKind,
  ): void {
    let sprite = this.spritePool.pop();

    if (!sprite) {
      sprite = createNumberSprite(formatAmount(amount, kind), colorForKind(kind));
    }

    const text = formatAmount(amount, kind);
    updateSpriteText(sprite, text, kind);
    sprite.userData.deltaTime = 0;
    sprite.visible = true;

    const jitterX = (Math.random() - 0.5) * 0.6;
    sprite.position.set(jitterX, START_Y, 0);
    parent.add(sprite);

    this.activeSprites.push(sprite);
    parent.add(sprite);
  }

  update(delta: number): void {
    for (const sprite of this.activeSprites) {
      sprite.userData.deltaTime += delta;
      const t = Math.min(sprite.userData.deltaTime / FLOATING_COMBAT_TEXT_DURATION, 1);
      sprite.position.y = START_Y + RISE * t;
      sprite.material.opacity = t > 0.5 ? (1 - t) * 2 : 1;

      if (t >= 1) {
        sprite.parent?.remove(sprite);
        sprite.visible = false;
        this.spritePool.push(sprite);
        this.activeSprites.splice(this.activeSprites.indexOf(sprite), 1);
      }
    }
  }

  destroy() {
    for (const sprite of this.activeSprites) {
      sprite.parent?.remove(sprite);
      disposeObject(sprite);
    }
    for (const sprite of this.spritePool) {
      disposeObject(sprite);
    }
    this.activeSprites = [];
    this.spritePool = [];
  }
}
