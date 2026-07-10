import type { PartyRoleName } from '../constants.ts';
import type { DamageEvent } from './damage.ts';

const EXPECTED_STACK_SHARE = 4;

export type DamageResolvedPayload = {
  patch: 1 | 2 | 'cleave';
  index?: number;
  events: DamageEvent[];
  stackInRange?: string[];
};

function patchLabel(patch: 1 | 2): string {
  return patch === 1 ? 'First wave AOE' : 'Second wave AOE';
}

function ordinal(n: number): string {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

/** Classify player faults for one damageResolved step. Returns messages and whether recording should stop. */
export function classifyPlayerFaults(
  payload: DamageResolvedPayload,
  playerRole: PartyRoleName,
  pinkRoles: PartyRoleName[],
  playerDownBefore: boolean,
  playerDownAfter: boolean
): { faults: string[]; closeRecording: boolean } {
  if (playerDownBefore) {
    return { faults: [], closeRecording: true };
  }

  const faults: string[] = [];

  if (payload.patch === 'cleave') {
    const hit = payload.events.some((e) => e.role === playerRole && e.source === 'cleave');
    if (hit) {
      const wave = (payload.index ?? 0) + 1;
      faults.push(`Cleave: Got hit by the ${ordinal(wave)} cleave`);
    }
    return { faults, closeRecording: playerDownAfter };
  }

  const label = patchLabel(payload.patch);
  const inPinkGroup = pinkRoles.includes(playerRole);
  const pinkHitsOnPlayer = payload.events.filter(
    (e) => e.role === playerRole && e.source === 'pink' && e.fromRole
  );
  const stackHits = payload.events.filter(
    (e) => e.role === playerRole && e.source === 'stack'
  );

  if (inPinkGroup) {
    // Clipped = player's own pink circle damaged someone else (e.g. stood on stack)
    const clipped = payload.events.filter(
      (e) =>
        e.source === 'pink' &&
        e.fromRole === playerRole &&
        e.role !== playerRole
    );
    if (clipped.length > 0) {
      faults.push(`${label}: Hit ${clipped.map((e) => e.role).join(', ')}`);
    }
  } else {
    for (const e of pinkHitsOnPlayer) {
      if (e.fromRole) {
        faults.push(`${label}: Got hit by ${e.fromRole}'s targeted AOE`);
      }
    }

    // Skip stack fault if player died to pink before stack resolved
    const diedBeforeStack =
      playerDownAfter && stackHits.length === 0 && pinkHitsOnPlayer.length > 0;
    if (!diedBeforeStack) {
      const inRange = payload.stackInRange ?? [];
      const shareCount = inRange.length;
      const playerInStack = inRange.includes(playerRole);
      if (!playerInStack || shareCount < EXPECTED_STACK_SHARE) {
        faults.push(`${label}: Too few sharing damage`);
      }
    }
  }

  return { faults, closeRecording: playerDownAfter };
}
