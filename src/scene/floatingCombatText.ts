import * as THREE from 'three';
import { FLOATING_COMBAT_TEXT_MS } from '../mechanics/timing.ts';
import { gTimer } from '../events/eventTimer.ts';

const START_Y = 3.5;
const RISE = 1.2;
const DAMAGE_COLOR = '#ff3b3b';
const HEAL_COLOR = '#3ce05a';
const SCORE_COLOR = '#efefef';
const BONUS_COLOR = '#ffd24a';

export type FloatingCombatKind = 'damage' | 'heal' | 'score' | 'bonus';

function formatAmount(amount: number, kind: FloatingCombatKind): string {
  if (kind === 'heal') return `+${amount}`;
  else if (kind === 'damage') return `-${amount}`;
  return `${amount}`;
}

function colorForKind(kind: FloatingCombatKind): string {
  if (kind === 'heal') return HEAL_COLOR;
  if (kind === 'score') return SCORE_COLOR;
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
  return sprite;
}

export function playFloatingCombatText(
  parent: THREE.Object3D,
  amount: number,
  kind: FloatingCombatKind,
): void {
  const text = formatAmount(amount, kind);
  const sprite = createNumberSprite(text, colorForKind(kind));

  const jitterX = (Math.random() - 0.5) * 0.6;
  sprite.position.set(jitterX, START_Y, 0);
  parent.add(sprite);

  const startTime = gTimer.getElapsed();
  const duration = FLOATING_COMBAT_TEXT_MS;
  const material = sprite.material as THREE.SpriteMaterial;

  function step() {
    const t = Math.min((gTimer.getElapsed() - startTime) / duration, 1);
    sprite.position.y = START_Y + RISE * t;
    material.opacity = (t > 0.5) ? (1 - t) * 2 : 1;

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      parent.remove(sprite);
      material.map?.dispose();
      material.dispose();
    }
  }
  requestAnimationFrame(step);
}
