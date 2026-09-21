import * as THREE from 'three';
import type { Character } from '../../character/character.ts';
import {
  DANGER_ZONE_RADIUS,
  FIELD_RADIUS,
  NPC_MOVE_SPEED,
  RANDOM_NPC_STACK_RADIUS,
} from '../../constants.ts';
import type { PartyRoleName } from '../../party/partyRole.ts';
import {
  computeHalfSpreadPosition,
  computeQuarterSpreadPosition,
  computeQuarterStackPosition,
} from './positions.ts';
import { z } from 'zod';
import { BeckonMoonlightEventSystem } from './beckonMoonlightEvents.ts';
import { StrategyId } from '../strategyCollection.ts';
import { logicTicker } from '@/ticker/ticker.ts';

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
  private eventListenerCleaners: (() => void)[] = [];
  private cleaveSafeNormals: { x: number; z: number }[] = [];
  private cleanupLogicUpdate: (() => void) | null = null;

  constructor(
    private npcs: Character[],
    private strategy: StrategyId,
  ) {
    for (const npc of npcs) {
      this.npcStates.set(npc.getRole(), 'wait');
    }
  }

  mountToEvents(timelineEvents: BeckonMoonlightEventSystem) {
    for (const cleaner of this.eventListenerCleaners) {
      cleaner();
    }
    this.eventListenerCleaners = [];

    if (this.cleanupLogicUpdate) {
      this.cleanupLogicUpdate();
    }
    this.cleanupLogicUpdate = logicTicker.add(({ delta }) => this.update(delta));

    // Clone spawned, record safe angles.
    this.cleaveSafeNormals = [];
    this.eventListenerCleaners.push(
      timelineEvents.on('cloneSpawned', ({ safeNormal }) => {
        this.cleaveSafeNormals.push(safeNormal);
      }),
    );
    // Patch 1 assigned, run to position immediately.
    this.eventListenerCleaners.push(
      timelineEvents.on('patch1Assigned', data => {
        this.spreadRoles = data.spreadRoles;
        this.stackRole = data.stackRole;
        this.spreadAndStack(0);
      }),
    );
    // Patch 2 assigned, record assigned roles while keeping avoiding cleaves.
    this.eventListenerCleaners.push(
      timelineEvents.on('patch2Assigned', data => {
        this.spreadRoles = data.spreadRoles;
        this.stackRole = data.stackRole;
      }),
    );
    // Patch 1 damage resolved, begin to avoid cleaves.
    this.eventListenerCleaners.push(
      timelineEvents.on('patch1DamageResolved', () => {
        this.avoidCleave(0);
      }),
    );
    // Cleave damage resolved, move accordingly.
    this.eventListenerCleaners.push(
      timelineEvents.on('cleaveDamageResolved', ({ index }) => {
        if (index === 0 || index === 1) {
          this.avoidCleave(index + 1);
        } else if (index === 2) {
          this.spreadAndStack(3);
        }
      }),
    );
  }

  update(dt: number) {
    // const phase = this.mechanic.getPhase();
    // this.updatePhase(phase);

    for (const npc of this.npcs) {
      if (npc.getIsDown()) continue;

      if (npc.isKnockingBack()) {
        npc.update(dt);
        continue;
      }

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

      npc.update(dt);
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

  private getSpreadTarget(role: PartyRoleName, cleaveIndex: 0 | 3): THREE.Vector3 | null {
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
    const safeNormal = this.cleaveSafeNormals[cleaveIndex];
    return safeNormal === undefined
      ? null
      : computeHalfSpreadPosition(role, new THREE.Vector3(safeNormal.x, 0, safeNormal.z));
  }

  private getHalfStackTarget(cleaveIndex: number): THREE.Vector3 | null {
    const currentCleaveSafeNormal = this.cleaveSafeNormals[cleaveIndex];
    if (currentCleaveSafeNormal === undefined) return null;

    const distance = FIELD_RADIUS * 0.15;
    const nextCleaveSafeNormal = this.cleaveSafeNormals[cleaveIndex + 1];

    if (nextCleaveSafeNormal === undefined) {
      return new THREE.Vector3(
        currentCleaveSafeNormal.x * distance,
        0,
        currentCleaveSafeNormal.z * distance,
      );
    }

    const x = currentCleaveSafeNormal.x + nextCleaveSafeNormal.x;
    const z = currentCleaveSafeNormal.z + nextCleaveSafeNormal.z;
    return new THREE.Vector3(x, 0, z).normalize().multiplyScalar(distance);
  }

  private getQuarterSpreadTarget(role: PartyRoleName, cleaveIndex: 0 | 3): THREE.Vector3 | null {
    const currentCleaveSafeNormal = this.cleaveSafeNormals[cleaveIndex];
    if (currentCleaveSafeNormal === undefined) return null;

    const siblingCleaveSafeNormal =
      cleaveIndex === 0 ? this.cleaveSafeNormals[1] : this.cleaveSafeNormals[2];
    if (siblingCleaveSafeNormal === undefined) return null;

    const x = currentCleaveSafeNormal.x + siblingCleaveSafeNormal.x;
    const z = currentCleaveSafeNormal.z + siblingCleaveSafeNormal.z;

    return computeQuarterSpreadPosition(role, new THREE.Vector3(x, 0, z).normalize());
  }

  private getQuarterStackTarget(cleaveIndex: 0 | 3): THREE.Vector3 | null {
    const currentCleaveSafeNormal = this.cleaveSafeNormals[cleaveIndex];
    if (currentCleaveSafeNormal === undefined) return null;

    const siblingCleaveSafeNormal =
      cleaveIndex === 0 ? this.cleaveSafeNormals[1] : this.cleaveSafeNormals[2];
    if (siblingCleaveSafeNormal === undefined) return null;

    const x = currentCleaveSafeNormal.x + siblingCleaveSafeNormal.x;
    const z = currentCleaveSafeNormal.z + siblingCleaveSafeNormal.z;

    return computeQuarterStackPosition(new THREE.Vector3(x, 0, z).normalize());
  }

  private getQuarterAvoidCleaveTarget(cleaveIndex: number): THREE.Vector3 | null {
    const currentCleaveSafeNormal = this.cleaveSafeNormals[cleaveIndex];
    if (currentCleaveSafeNormal === undefined) return null;

    const siblingCleaveSafeNormal =
      cleaveIndex === 0 ? this.cleaveSafeNormals[1] : this.cleaveSafeNormals[2];
    if (siblingCleaveSafeNormal === undefined) return null;

    const x = currentCleaveSafeNormal.x + siblingCleaveSafeNormal.x;
    const z = currentCleaveSafeNormal.z + siblingCleaveSafeNormal.z;

    return new THREE.Vector3(x, 0, z).normalize();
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
