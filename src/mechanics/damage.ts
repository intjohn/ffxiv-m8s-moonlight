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
import { gameEventSystem } from '@/events/gameEventSystem.ts';

export interface DamageEvent {
  role: string;
  amount: number;
  source: string;
  fromRole?: string;
  shareCount?: number;
}

export interface StackResolveResult {
  events: DamageEvent[];
  inRangeRoles: string[];
}

function horizontalDistance(a: THREE.Vector3, b: THREE.Vector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function applyDeadZone(characters: Character[]): DamageEvent[] {
  const events: DamageEvent[] = [];
  for (const c of characters) {
    if (!c.getIsDown() && c.isInDangerZone(DANGER_ZONE_RADIUS)) {
      c.knockDown();
      c.showDamageNumber(Number.MAX_VALUE);
      gameEventSystem.emit('updatePartyHp', c.getRole(), c.getHp());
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
    const fromRole = marked.getRole();
    for (const c of characters) {
      if (c.getIsDown()) continue;
      const dist = horizontalDistance(c.getPosition(), center);
      if (dist <= PINK_CIRCLE_RADIUS) {
        c.takeDamage(PINK_AOE_DAMAGE);
        gameEventSystem.emit('updatePartyHp', c.getRole(), c.getHp());
        events.push({
          role: c.getRole(),
          amount: PINK_AOE_DAMAGE,
          source: 'pink',
          fromRole,
        });
      }
    }
  }
  return events;
}

export function resolveStack(
  characters: Character[],
  stackRole: string | null
): StackResolveResult {
  if (!stackRole) return { events: [], inRangeRoles: [] };
  const events: DamageEvent[] = [];
  const stackChar = characters.find((c) => c.getRole() === stackRole);
  if (!stackChar || stackChar.getIsDown()) return { events, inRangeRoles: [] };

  const center = stackChar.getPosition();
  const inRange = characters.filter((c) => {
    if (c.getIsDown()) return false;
    return horizontalDistance(c.getPosition(), center) <= STACK_CIRCLE_RADIUS;
  });
  const inRangeRoles = inRange.map((c) => c.getRole());

  if (inRange.length === 0) return { events, inRangeRoles };
  const perChar = Math.floor(STACK_TOTAL_DAMAGE / inRange.length);
  for (const c of inRange) {
    c.takeDamage(perChar);
    gameEventSystem.emit('updatePartyHp', c.getRole(), c.getHp());
    events.push({
      role: c.getRole(),
      amount: perChar,
      source: 'stack',
      shareCount: inRange.length,
    });
  }
  return { events, inRangeRoles };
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
      gameEventSystem.emit('updatePartyHp', c.getRole(), c.getHp());
      events.push({ role: c.getRole(), amount: CLEAVE_DAMAGE, source: 'cleave' });
    }
  }
  return events;
}

export function applyHeal(characters: Character[]): void {
  for (const c of characters) {
    c.heal(POST_PATCH_HEAL);
    gameEventSystem.emit('updatePartyHp', c.getRole(), c.getHp());
  }
}

export type { SafeHalfInfo };
