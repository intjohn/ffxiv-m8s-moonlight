import * as THREE from 'three';
import type { Character } from '../character/character.ts';
import {
  DANGER_ZONE_RADIUS,
  FIELD_RADIUS,
  NPC_MOVE_SPEED,
  RANDOM_NPC_STACK_RADIUS,
} from '../constants.ts';
import type { PartyRoleName } from '../party/partyRole.ts';
import type { BeckonMoonlightMechanic } from '../mechanics/beckonMoonlight.ts';
import {
  getSafeHalfFromCleave,
  computeSpreadPosition,
  getSafeQuarterFromCleave,
  computeQuarterSpreadPosition,
  computeQuarterStackPosition,
} from '../mechanics/positions.ts';
import { z } from 'zod';

export type NpcState = 'wait' | 'spread' | 'stack' | 'hold' | 'reposition';

export const spreadStrategySchema = z.enum(['Game8', 'MMW']);
export type SpreadStrategy = z.infer<typeof spreadStrategySchema>;

type RandomStackTargetOptions = {
  range?: number;
  invert?: boolean;
};

export class NpcStrategyAI {
  private npcStates = new Map<PartyRoleName, NpcState>();
  private targets = new Map<PartyRoleName, THREE.Vector3>();
  // private currentPatch: 1 | 2 = 1;
  private spreadRoles: PartyRoleName[] = [];
  private stackRole: PartyRoleName | null = null;

  constructor(
    private npcs: Character[],
    private mechanic: BeckonMoonlightMechanic,
    private strategy: SpreadStrategy,
  ) {
    for (const npc of npcs) {
      this.npcStates.set(npc.getRole(), 'wait');
    }
  }

  update() {
    // const phase = this.mechanic.getPhase();
    // this.updatePhase(phase);

    for (const npc of this.npcs) {
      if (npc.getIsDown()) continue;

      const role = npc.getRole();
      const state = this.npcStates.get(role) ?? 'wait';
      const target = this.targets.get(role);

      if (state === 'spread' || state === 'stack' || state === 'reposition') {
        if (target) {
          const arrived = npc.moveToward(target, NPC_MOVE_SPEED);
          if (arrived) {
            this.npcStates.set(role, 'hold');
          }
        }
      }

      if (npc.isInDangerZone(DANGER_ZONE_RADIUS)) {
        const center = new THREE.Vector3(0, 0, 0);
        npc.moveToward(center, NPC_MOVE_SPEED * 1.5);
      }

      npc.update();
    }
  }

  // onMarksAssigned(patch: 1 | 2) {
  //   this.currentPatch = patch;
  //   this.assignTargets(patch);
  // }

  onMechanicEvent(event: string, _data?: unknown) {
    if (event === 'marksAssigned') {
      const {
        patch,
        pink: spreadRoles,
        stack: stackRole,
      } = _data as { patch: 1 | 2; pink: PartyRoleName[]; stack: PartyRoleName | null };
      this.spreadRoles = spreadRoles;
      this.stackRole = stackRole;
      if (patch === 1) {
        this.spreadAndStack(0);
      }
    } else if (event === 'damageResolved') {
      const { patch, index } = _data as { patch: 1 | 2 | 'cleave'; index?: number };
      if (patch === 1) {
        this.avoidCleave(0);
      } else if (patch === 'cleave') {
        if (index === 0 || index === 1) {
          this.avoidCleave(index + 1);
        } else if (index === 2) {
          this.spreadAndStack(3);
        }
      }
    }
  }

  private avoidCleave(cleaveIndex: number) {
    const stackPos = this.getAvoidCleaveTarget(cleaveIndex);
    if (stackPos) {
      for (const npc of this.npcs) {
        if (npc.getIsDown()) continue;
        const role = npc.getRole();
        this.targets.set(role, this.getRandomStackTarget(stackPos, { range: Math.PI * 0.5 }));
        this.npcStates.set(role, 'stack');
      }
    }
  }

  private spreadAndStack(cleaveIndex: 0 | 3) {
    const stackPos = this.getStackTarget(cleaveIndex);
    for (const npc of this.npcs) {
      const role = npc.getRole();
      if (npc.getIsDown()) continue;

      if (this.spreadRoles.includes(role)) {
        const pos = this.getSpreadTarget(role, cleaveIndex);
        if (pos) {
          this.targets.set(role, pos);
          this.npcStates.set(role, 'spread');
        }
      } else if (this.stackRole && stackPos) {
        this.targets.set(
          role,
          role === this.stackRole
            ? stackPos
            : this.getRandomStackTarget(stackPos, { invert: this.strategy === 'MMW' }),
        );
        this.npcStates.set(role, 'stack');
      }
    }
  }

  private getAvoidCleaveTarget(cleaveIndex: number): THREE.Vector3 | null {
    if (this.strategy === 'Game8') {
      return this.getHalfStackTarget(cleaveIndex);
    } else {
      return this.getQuarterAvoidCleaveTarget(cleaveIndex);
    }
  }

  private getSpreadTarget(role: PartyRoleName, cleaveIndex: number): THREE.Vector3 | null {
    if (this.strategy === 'Game8') {
      return this.getHalfSpreadTarget(role, cleaveIndex);
    } else {
      return this.getQuarterSpreadTarget(role, cleaveIndex);
    }
  }

  private getStackTarget(cleaveIndex: 0 | 3): THREE.Vector3 | null {
    if (this.strategy === 'Game8') {
      return this.getHalfStackTarget(cleaveIndex);
    } else {
      return this.getQuarterStackTarget(cleaveIndex);
    }
  }

  private getHalfSpreadTarget(role: PartyRoleName, cleaveIndex: number): THREE.Vector3 | null {
    const { patch1PinkRoles, patch2PinkRoles, clones } = this.mechanic.getState();

    const patch = cleaveIndex < 2 ? 1 : 2;
    const pinkRoles = patch === 1 ? patch1PinkRoles : patch2PinkRoles;
    if (!pinkRoles.includes(role) || !clones) return null;

    const safeHalf = getSafeHalfFromCleave(clones[cleaveIndex]);
    return computeSpreadPosition(role, pinkRoles, safeHalf.safeNormal);
  }

  private getHalfStackTarget(cleaveIndex: number): THREE.Vector3 | null {
    const cleaveNormal = this.mechanic.getCleaveNormal(cleaveIndex);
    if (!cleaveNormal) return null;

    const nextCleaveNormal = this.mechanic.getCleaveNormal(cleaveIndex + 1);
    const safeNormal = cleaveNormal.clone().negate();

    if (!nextCleaveNormal) {
      return safeNormal.clone().multiplyScalar(FIELD_RADIUS * 0.15);
    }

    const nextSafeNormal = nextCleaveNormal.clone().negate();
    return new THREE.Vector3()
      .addVectors(safeNormal, nextSafeNormal)
      .normalize()
      .multiplyScalar(FIELD_RADIUS * 0.15);
  }

  private getQuarterSpreadTarget(role: PartyRoleName, cleaveIndex: number): THREE.Vector3 | null {
    const { patch1PinkRoles, patch2PinkRoles, clones } = this.mechanic.getState();

    const patch = cleaveIndex < 2 ? 1 : 2;
    const pinkRoles = patch === 1 ? patch1PinkRoles : patch2PinkRoles;
    if (!pinkRoles.includes(role) || !clones) return null;

    const cloneIndex1 = (patch - 1) * 2;
    const cloneIndex2 = cloneIndex1 + 1;
    const safeQuarter = getSafeQuarterFromCleave(clones[cloneIndex1], clones[cloneIndex2]);
    return computeQuarterSpreadPosition(role, safeQuarter);
  }

  private getQuarterStackTarget(cleaveIndex: 0 | 3): THREE.Vector3 | null {
    const { clones } = this.mechanic.getState();
    const cloneIndex1 = cleaveIndex === 0 ? 0 : 2;
    const safeQuarter = getSafeQuarterFromCleave(clones[cloneIndex1], clones[cloneIndex1 + 1]);
    return computeQuarterStackPosition(safeQuarter);
  }

  private getQuarterAvoidCleaveTarget(cleaveIndex: number): THREE.Vector3 | null {
    const { clones } = this.mechanic.getState();
    const cloneIndex1 = cleaveIndex === 3 ? 2 : cleaveIndex;
    return getSafeQuarterFromCleave(clones[cloneIndex1], clones[cloneIndex1 + 1]);
  }

  private getRandomStackTarget(
    stackTarget: THREE.Vector3,
    options: RandomStackTargetOptions = { range: Math.PI, invert: false },
  ): THREE.Vector3 {
    const range = options.range ?? Math.PI;
    const invert = options.invert ?? false;
    const centerAngle = Math.atan2(stackTarget.x, stackTarget.z);
    const randomAngle = centerAngle + (Math.random() - 0.5) * range + (invert ? Math.PI : 0);
    const randomRadius = Math.random() * RANDOM_NPC_STACK_RADIUS;
    return new THREE.Vector3(
      stackTarget.x + Math.sin(randomAngle) * randomRadius,
      0,
      stackTarget.z + Math.cos(randomAngle) * randomRadius,
    );
  }
}
