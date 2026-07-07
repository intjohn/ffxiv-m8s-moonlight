import * as THREE from 'three';
import type { Character } from '../character/character.ts';
import { DANGER_ZONE_RADIUS, NPC_MOVE_SPEED, type PartyRoleName } from '../constants.ts';
import type { BeckonMoonlightMechanic } from '../mechanics/beckonMoonlight.ts';
import type { MechanicPhase } from '../mechanics/beckonMoonlight.ts';

export type NpcState = 'wait' | 'spread' | 'stack' | 'hold' | 'reposition';

export class NpcStrategyAI {
  private npcStates = new Map<PartyRoleName, NpcState>();
  private targets = new Map<PartyRoleName, THREE.Vector3>();
  private currentPatch: 1 | 2 = 1;

  constructor(
    private npcs: Character[],
    private mechanic: BeckonMoonlightMechanic
  ) {
    for (const npc of npcs) {
      this.npcStates.set(npc.getRole(), 'wait');
    }
  }

  update() {
    const phase = this.mechanic.getPhase();
    this.updatePhase(phase);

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
    }
  }

  onMarksAssigned(patch: 1 | 2) {
    this.currentPatch = patch;
    this.assignTargets(patch);
  }

  private updatePhase(phase: MechanicPhase) {
    if (phase === 'markPatch1') {
      this.currentPatch = 1;
      this.assignTargets(1);
    } else if (phase === 'markPatch2') {
      this.currentPatch = 2;
      this.assignTargets(2);
      for (const npc of this.npcs) {
        const role = npc.getRole();
        if (this.mechanic.isPinkRole(role, 2) || this.mechanic.isStackRole(role, 2)) {
          this.npcStates.set(role, 'reposition');
        }
      }
    } else if (phase === 'cleaveSequence' && this.mechanic.getState().cleaveIndex >= 1 && this.currentPatch === 1) {
      this.currentPatch = 2;
      this.assignTargets(2);
      for (const npc of this.npcs) {
        const role = npc.getRole();
        if (this.mechanic.isPinkRole(role, 2) || this.mechanic.isStackRole(role, 2)) {
          this.npcStates.set(role, 'reposition');
        }
      }
    }
  }

  private assignTargets(patch: 1 | 2) {
    const stackPos = this.mechanic.getStackTarget(patch);
    const stackRole = patch === 1
      ? this.mechanic.getState().patch1StackRole
      : this.mechanic.getState().patch2StackRole;

    for (const npc of this.npcs) {
      const role = npc.getRole();
      if (npc.getIsDown()) continue;

      if (this.mechanic.isPinkRole(role, patch)) {
        const pos = this.mechanic.getSpreadTarget(role, patch);
        if (pos) {
          this.targets.set(role, pos);
          this.npcStates.set(role, patch === 1 ? 'spread' : 'reposition');
        }
      } else if (stackPos) {
        const offset = role === stackRole
          ? new THREE.Vector3(0, 0, 0)
          : new THREE.Vector3((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2);
        this.targets.set(role, stackPos.clone().add(offset));
        this.npcStates.set(role, patch === 1 ? 'stack' : 'reposition');
      }
    }
  }
}
