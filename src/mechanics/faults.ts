import type { PartyRoleName } from '@/party/partyRole.ts';
import type { DamageEvent } from './damage.ts';

const EXPECTED_STACK_SHARE = 4;

let faultId = 0;

export type CleaveFault = {
  id: number;
  type: 'cleave';
  wave: number;
};

export type MurdererFault = {
  id: number;
  type: 'murderer';
  wave: number;
  targets: PartyRoleName[];
};

export type VictimFault = {
  id: number;
  type: 'victim';
  wave: number;
  sources: PartyRoleName[];
};

export type StackFault = {
  id: number;
  type: 'stack';
  wave: number;
  shareCount: number;
};

export type Fault = CleaveFault | MurdererFault | VictimFault | StackFault;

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
): { fault: Fault | null; closeRecording: boolean } {
  if (playerDownBefore) {
    return { fault: null, closeRecording: true };
  }

  let fault: Fault | null = null;

  if (payload.patch === 'cleave') {
    const hit = payload.events.some((e) => e.role === playerRole && e.source === 'cleave');
    if (hit) {
      const wave = (payload.index ?? 0) + 1;
      fault = { id: faultId++, type: 'cleave', wave };
    }
    return { fault, closeRecording: playerDownAfter };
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
      fault = { id: faultId++, type: 'murderer', wave: payload.patch, targets: clipped.map((e) => e.role) as PartyRoleName[] };
    }
  } else {
    for (const e of pinkHitsOnPlayer) {
      if (e.fromRole) {
        fault = { id: faultId++, type: 'victim', wave: payload.patch, sources: [e.fromRole as PartyRoleName] };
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
        fault = { id: faultId++, type: 'stack', wave: payload.patch, shareCount };
      }
    }
  }

  return { fault, closeRecording: playerDownAfter };
}
