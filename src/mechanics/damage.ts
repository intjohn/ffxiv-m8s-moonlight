import * as THREE from 'three';
import type { Character } from '../character/character.ts';
import {
  CLEAVE_DAMAGE,
  DANGER_ZONE_RADIUS,
  PINK_AOE_DAMAGE,
  PINK_CIRCLE_RADIUS,
  POST_PATCH_HEAL,
  STACK_CIRCLE_RADIUS,
  STACK_TOTAL_DAMAGE,
} from '../constants.ts';
import { isInDamagedHalf } from './positions.ts';
import type { SafeHalfInfo } from './positions.ts';

export interface DamageEvent {
  role: string;
  amount: number;
  source: string;
}

export function applyDeadZone(characters: Character[]): DamageEvent[] {
  const events: DamageEvent[] = [];
  for (const c of characters) {
    if (!c.getIsDown() && c.isInDangerZone(DANGER_ZONE_RADIUS)) {
      c.knockDown();
      events.push({ role: c.getRole(), amount: Infinity, source: 'deadZone' });
    }
  }
  return events;
}

export function resolvePinkAoE(
  characters: Character[],
  markedRoles: string[]
): DamageEvent[] {
  const events: DamageEvent[] = [];
  for (const marked of characters) {
    if (!markedRoles.includes(marked.getRole())) continue;
    const center = marked.getPosition();
    for (const c of characters) {
      if (c.getIsDown()) continue;
      const dist = c.getPosition().distanceTo(center);
      if (dist <= PINK_CIRCLE_RADIUS) {
        c.takeDamage(PINK_AOE_DAMAGE);
        events.push({ role: c.getRole(), amount: PINK_AOE_DAMAGE, source: 'pink' });
      }
    }
  }
  return events;
}

export function resolveStack(
  characters: Character[],
  stackRole: string | null
): DamageEvent[] {
  if (!stackRole) return [];
  const events: DamageEvent[] = [];
  const stackChar = characters.find((c) => c.getRole() === stackRole);
  if (!stackChar || stackChar.getIsDown()) return events;

  const center = stackChar.getPosition();
  const inRange = characters.filter((c) => {
    if (c.getIsDown()) return false;
    return c.getPosition().distanceTo(center) <= STACK_CIRCLE_RADIUS;
  });

  if (inRange.length === 0) return events;
  const perChar = Math.floor(STACK_TOTAL_DAMAGE / inRange.length);
  for (const c of inRange) {
    c.takeDamage(perChar);
    events.push({ role: c.getRole(), amount: perChar, source: 'stack' });
  }
  return events;
}

export function resolveCleave(
  characters: Character[],
  damagedNormal: THREE.Vector3
): DamageEvent[] {
  const events: DamageEvent[] = [];
  for (const c of characters) {
    if (c.getIsDown()) continue;
    if (isInDamagedHalf(c.getPosition(), damagedNormal)) {
      c.takeDamage(CLEAVE_DAMAGE);
      events.push({ role: c.getRole(), amount: CLEAVE_DAMAGE, source: 'cleave' });
    }
  }
  return events;
}

export function applyHeal(characters: Character[]): void {
  for (const c of characters) {
    c.heal(POST_PATCH_HEAL);
  }
}

export type { SafeHalfInfo };
