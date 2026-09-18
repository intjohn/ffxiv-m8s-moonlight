import type { PartyRoleName } from '@/party/partyRole.ts';
import type { DamageEvent } from './damage.ts';
import { faultManager, FaultBase } from '@/faults/faultManager.ts';
import { Character } from '@/character/character.ts';
import { BeckonMoonlightEventSystem } from './beckonMoonlightEvents.ts';

const I18N_NS = 'beckonMoonlight';
const I18N_KEY_PREFIX = 'faults';
const EXPECTED_STACK_SHARE = 4;

const getPrefix = (key: string) => `${I18N_NS}:${I18N_KEY_PREFIX}.${key}`;

export type DamageResolvedPayload = {
  patch: 1 | 2 | 'cleave';
  index?: number;
  events: DamageEvent[];
  stackInRange?: string[];
};

class CleaveFault extends FaultBase {
  public readonly wave: number;
  constructor(wave: number) {
    super('cleave');
    this.wave = wave;
  }
}

class MurdererFault extends FaultBase {
  public readonly wave: number;
  public readonly targets: PartyRoleName[];
  constructor(wave: number, targets: PartyRoleName[]) {
    super('murderer');
    this.wave = wave;
    this.targets = targets;
  }
}

class VictimFault extends FaultBase {
  public readonly wave: number;
  public readonly sources: PartyRoleName[];
  constructor(wave: number, sources: PartyRoleName[]) {
    super('victim');
    this.wave = wave;
    this.sources = sources;
  }
}

class StackFault extends FaultBase {
  public readonly wave: number;
  public readonly shareCount: number;
  constructor(wave: number, shareCount: number) {
    super('stack');
    this.wave = wave;
    this.shareCount = shareCount;
  }
}

faultManager.registerFaultParser((t, fault) => {
  if (fault instanceof CleaveFault) {
    return t(getPrefix('cleave'), { wave: fault.wave });
  }
  if (fault instanceof MurdererFault) {
    return t(getPrefix('murderer'), { wave: fault.wave, targets: fault.targets.join(', ') });
  }
  if (fault instanceof VictimFault) {
    return t(getPrefix('victim'), { wave: fault.wave, sources: fault.sources.join(', ') });
  }
  if (fault instanceof StackFault) {
    return t(getPrefix('stack'), { wave: fault.wave, shareCount: fault.shareCount });
  }
  return null;
});

/** Classify player faults for one damageResolved step. Returns messages and whether recording should stop. */
export function classifyPlayerFaults(
  payload: DamageResolvedPayload,
  playerRole: PartyRoleName,
  pinkRoles: PartyRoleName[],
  playerDownBefore: boolean,
  playerDownAfter: boolean,
): boolean {
  if (playerDownBefore) {
    return true;
  }

  if (payload.patch === 'cleave') {
    const hit = payload.events.some(e => e.role === playerRole && e.source === 'cleave');
    if (hit) {
      const wave = (payload.index ?? 0) + 1;
      faultManager.addFault(new CleaveFault(wave));
    }
    return playerDownAfter;
  }

  const inPinkGroup = pinkRoles.includes(playerRole);
  const pinkHitsOnPlayer = payload.events.filter(
    e => e.role === playerRole && e.source === 'pink' && e.fromRole,
  );
  const stackHits = payload.events.filter(e => e.role === playerRole && e.source === 'stack');

  if (inPinkGroup) {
    // Clipped = player's own pink circle damaged someone else (e.g. stood on stack)
    const clipped = payload.events.filter(
      e => e.source === 'pink' && e.fromRole === playerRole && e.role !== playerRole,
    );
    if (clipped.length > 0) {
      faultManager.addFault(
        new MurdererFault(payload.patch, clipped.map(e => e.role) as PartyRoleName[]),
      );
    }
  } else {
    for (const e of pinkHitsOnPlayer) {
      if (e.fromRole) {
        faultManager.addFault(new VictimFault(payload.patch, [e.fromRole as PartyRoleName]));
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
        faultManager.addFault(new StackFault(payload.patch, shareCount));
      }
    }
  }

  return playerDownAfter;
}

export class FaultMonitor {
  private spreadRoles: PartyRoleName[] = [];
  private timelineEventListenerCleaners: (() => void)[] = [];

  constructor(
    private readonly player: Character,
    private readonly timelineEvents: BeckonMoonlightEventSystem,
  ) {}

  private classifyCleaveDamage(index: number, events: DamageEvent[]) {
    for (const e of events) {
      if (e.role === this.player.getRole()) {
        faultManager.addFault(new CleaveFault(index + 1));
      }
    }
    if (this.player.getIsDown()) {
      this.closeMonitoring();
    }
  }

  start() {
    this.startMonitoring();
  }

  stop() {
    this.closeMonitoring();
  }

  private classifyPatchDamage(patch: 1 | 2, events: DamageEvent[], stackInRange: string[]) {
    const shouldPlayerSpread = this.spreadRoles.includes(this.player.getRole());
    const isPlayerHitByStack = events.some(
      e => e.role === this.player.getRole() && e.source === 'stack',
    );

    if (shouldPlayerSpread) {
      const clipped = events.filter(
        e =>
          e.source === 'pink' &&
          e.fromRole === this.player.getRole() &&
          e.role !== this.player.getRole(),
      );
      if (clipped.length > 0) {
        faultManager.addFault(
          new MurdererFault(patch, clipped.map(e => e.role) as PartyRoleName[]),
        );
      }
    } else {
      for (const e of events) {
        if (e.role === this.player.getRole() && e.source === 'pink' && e.fromRole) {
          faultManager.addFault(new VictimFault(patch, [e.fromRole as PartyRoleName]));
        }
      }
      const isPlayerEscapedFromStack = !this.player.getIsDown() && !isPlayerHitByStack;
      const isPlayerHitAlone = isPlayerHitByStack && stackInRange.length < EXPECTED_STACK_SHARE;
      if (isPlayerEscapedFromStack || isPlayerHitAlone) {
        faultManager.addFault(new StackFault(patch, stackInRange.length));
      }
    }

    if (this.player.getIsDown()) {
      this.closeMonitoring();
    }
  }

  private startMonitoring() {
    for (const cleaner of this.timelineEventListenerCleaners) {
      cleaner();
    }
    this.timelineEventListenerCleaners = [];
    this.timelineEventListenerCleaners.push(
      this.timelineEvents.on('patch1Assigned', ({ spreadRoles }) => {
        this.spreadRoles = spreadRoles;
      }),
    );
    this.timelineEventListenerCleaners.push(
      this.timelineEvents.on('patch2Assigned', ({ spreadRoles }) => {
        this.spreadRoles = spreadRoles;
      }),
    );
    this.timelineEventListenerCleaners.push(
      this.timelineEvents.on('patch1DamageResolved', ({ events, stackInRange }) => {
        this.classifyPatchDamage(1, events, stackInRange ?? []);
      }),
    );
    this.timelineEventListenerCleaners.push(
      this.timelineEvents.on('patch2DamageResolved', ({ events, stackInRange }) => {
        this.classifyPatchDamage(2, events, stackInRange ?? []);
      }),
    );
    this.timelineEventListenerCleaners.push(
      this.timelineEvents.on('cleaveDamageResolved', ({ index, events }) => {
        this.classifyCleaveDamage(index, events);
      }),
    );
  }

  private closeMonitoring() {
    for (const cleaner of this.timelineEventListenerCleaners) {
      cleaner();
    }
    this.timelineEventListenerCleaners = [];
  }
}
