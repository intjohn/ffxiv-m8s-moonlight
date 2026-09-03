import * as THREE from 'three';
import type { Character } from '../../character/character.ts';
import { POST_PATCH_HEAL, type SwordSide } from '../../constants.ts';
import { DPS_ROLES, TANK_HEALER_ROLES, type PartyRoleName } from '@/party/partyRole';
import {
  applyHeal,
  resolveCleave,
  resolvePinkAoE,
  resolveStack,
  type DamageEvent,
} from './damage.ts';
import {
  getCardinalFromIndex,
  getSafeHalfFromCleave,
  type CloneData,
  type SafeHalfInfo,
} from './positions.ts';
import { createCleaveOverlay, getCleaveDamagedNormal } from './cleave.ts';
import { playSfx } from '../../audio/audioManager.ts';
import {
  CLEAVE_DURATION,
  CLEAVE_INTERVAL,
  CLEAVE_OVERLAY_OFF_DELAY,
  CLEAVE_START_DELAY,
  CLONE_SPAWN_INTERVAL,
  END_DELAY,
  HEAL_DELAY,
  MARK_PATCH1_DELAY,
  RESOLVE_PATCH1_DELAY,
  RESOLVE_PATCH2_DELAY,
} from './timing.ts';
import { eventTimer } from '@/events/eventTimer';
import { gTimer } from '@/gTimer';
import { BossCleaveClone } from './bossCleaveClone.ts';
import { PinkAoeMark } from './pinkAoeMark.ts';
import { StackAoeMark } from './stackAoeMark.ts';
import { useGameStore } from '@/store/gameStore.ts';

export type MechanicPhase =
  | 'countdown'
  | 'cloneSpawn'
  | 'markPatch1'
  | 'resolvePatch1'
  | 'cleaveSequence'
  | 'markPatch2'
  | 'resolvePatch2'
  | 'ending'
  | 'complete';

type PatchGroup = 'dps' | 'tankHealer';

export interface MechanicState {
  phase: MechanicPhase;
  clones: CloneData[];
  bossCleaveClones: BossCleaveClone[];
  patch1PinkRoles: PartyRoleName[];
  patch1StackRole: PartyRoleName | null;
  patch2PinkRoles: PartyRoleName[];
  patch2StackRole: PartyRoleName | null;
  safeHalf: SafeHalfInfo | null;
  cleaveIndex: number;
  patch1Group: PatchGroup;
}

export type MechanicCallback = (event: string, data?: unknown) => void;

function getRandomPatchGroup(): PatchGroup {
  return Math.random() < 0.5 ? 'dps' : 'tankHealer';
}

function getPlayerPatchGroup(): PatchGroup {
  const playerRole = useGameStore.getState().playerRole;
  return playerRole.startsWith('D') ? 'dps' : 'tankHealer';
}

function getAnotherPatchGroup(group: PatchGroup): PatchGroup {
  return group === 'dps' ? 'tankHealer' : 'dps';
}

export class BeckonMoonlightMechanic {
  private state: MechanicState;
  private characters: Character[] = [];
  private scene: THREE.Scene;
  private callbacks: MechanicCallback[] = [];
  private cleaveOverlays: THREE.Mesh[] = [];
  private spawnDirection = 1;
  private spawnStartCardinal = 0;
  private pinkAoeMarks: PinkAoeMark[] = [];
  private stackAoeMark: StackAoeMark | null = null;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.state = this.createInitialState();
  }

  private createInitialState(): MechanicState {
    return {
      phase: 'countdown',
      clones: [],
      bossCleaveClones: [],
      patch1PinkRoles: [],
      patch1StackRole: null,
      patch2PinkRoles: [],
      patch2StackRole: null,
      safeHalf: null,
      cleaveIndex: 0,
      patch1Group: useGameStore.getState().forceSecondPatch
        ? getAnotherPatchGroup(getPlayerPatchGroup())
        : getRandomPatchGroup(),
    };
  }

  onEvent(cb: MechanicCallback) {
    this.callbacks.push(cb);
  }

  private emit(event: string, data?: unknown) {
    this.callbacks.forEach(cb => cb(event, data));
  }

  setCharacters(chars: Character[]) {
    this.characters = chars;
  }

  getState(): MechanicState {
    return this.state;
  }

  getPhase(): MechanicPhase {
    return this.state.phase;
  }

  getCleaveNormal(cleaveIndex: number): THREE.Vector3 | null {
    if (cleaveIndex >= this.state.clones.length) return null;
    return getCleaveDamagedNormal(this.state.clones[cleaveIndex]);
  }

  start() {
    this.reset();
    this.state.phase = 'cloneSpawn';
    this.spawnDirection = Math.random() < 0.5 ? 1 : -1;
    this.spawnStartCardinal = Math.floor(Math.random() * 4);
    this.emit('phaseChange', 'cloneSpawn');
    this.scheduleCloneSpawns();
  }

  private reset() {
    // Clear pink AOE marks
    for (const mark of this.pinkAoeMarks) {
      mark.dispose();
    }
    this.pinkAoeMarks = [];
    // Clear stack AOE mark
    if (this.stackAoeMark) {
      this.stackAoeMark.dispose();
      this.stackAoeMark = null;
    }
    // Clear cleave overlays
    for (const overlay of this.cleaveOverlays) {
      this.scene.remove(overlay);
      overlay.geometry.dispose();
      (overlay.material as THREE.Material).dispose();
    }
    this.cleaveOverlays = [];
    // Clear boss cleave clones
    for (const clone of this.state.bossCleaveClones) {
      this.scene.remove(clone.getMesh());
      clone.dispose();
    }
    for (const c of this.characters) {
      c.setMarkType(null);
    }
    this.state = this.createInitialState();
    this.spawnDirection = 1;
    this.spawnStartCardinal = 0;
  }

  private scheduleCloneSpawns() {
    for (let i = 0; i < 4; i++) {
      eventTimer.setTimeout(() => this.spawnClone(i), i * CLONE_SPAWN_INTERVAL);
    }
  }

  private spawnClone(index: number) {
    const cardinalIndex = (this.spawnStartCardinal + index * this.spawnDirection + 8) % 4;
    const cardinal = getCardinalFromIndex(cardinalIndex);
    const swordSide: SwordSide = Math.random() < 0.5 ? 'left' : 'right';

    const cloneData: CloneData = { cardinal, swordSide, spawnIndex: index };
    this.state.clones.push(cloneData);

    const clone = new BossCleaveClone(cloneData);
    this.scene.add(clone.getMesh());
    this.state.bossCleaveClones.push(clone);

    if (index === 3) {
      clone.spawn(() => this.onAllClonesArrived());
    } else {
      clone.spawn();
    }

    this.emit('cloneSpawned', { index, cardinal, swordSide });
  }

  private onAllClonesArrived() {
    this.state.phase = 'markPatch1';
    this.emit('phaseChange', 'markPatch1');

    const group = this.state.patch1Group === 'dps' ? DPS_ROLES : TANK_HEALER_ROLES;
    const otherGroup = this.state.patch1Group === 'dps' ? TANK_HEALER_ROLES : DPS_ROLES;

    this.state.patch1PinkRoles = [...group];
    const stackCandidates = otherGroup.filter(r => {
      const c = this.characters.find(ch => ch.getRole() === r);
      return c && !c.getIsDown();
    });
    this.state.patch1StackRole =
      stackCandidates[Math.floor(Math.random() * stackCandidates.length)] ?? null;

    if (this.state.clones.length > 0) {
      this.state.safeHalf = getSafeHalfFromCleave(this.state.clones[0]);
    }

    eventTimer.setTimeout(() => this.assignPatch1Marks(), MARK_PATCH1_DELAY);
  }

  private assignPatch1Marks() {
    for (const role of this.state.patch1PinkRoles) {
      const c = this.characters.find(ch => ch.getRole() === role);
      if (!c) continue;
      c.setMarkType('pink');
      const mark = new PinkAoeMark(() =>
        this.pinkAoeMarks.splice(this.pinkAoeMarks.indexOf(mark), 1),
      );
      c.addEffect(mark.getEffect());
      this.pinkAoeMarks.push(mark);
    }
    if (this.state.patch1StackRole) {
      const c = this.characters.find(ch => ch.getRole() === this.state.patch1StackRole);
      if (c && !c.getIsDown()) {
        c.setMarkType('stack');
        const mark = new StackAoeMark(() => (this.stackAoeMark = null));
        c.addEffect(mark.getEffect());
        this.stackAoeMark = mark;
      }
    }

    this.emit('marksAssigned', {
      patch: 1,
      pink: this.state.patch1PinkRoles,
      stack: this.state.patch1StackRole,
    });
    if (this.state.safeHalf) {
      this.emit('safeHalf', this.state.safeHalf);
    }

    eventTimer.setTimeout(() => this.resolvePatch1(), RESOLVE_PATCH1_DELAY);
  }

  private resolvePatch1() {
    this.state.phase = 'resolvePatch1';
    const events: DamageEvent[] = [];
    events.push(...resolvePinkAoE(this.characters, this.state.patch1PinkRoles));
    const stack = resolveStack(this.characters, this.state.patch1StackRole);
    events.push(...stack.events);
    // this.playResolveVfx(this.state.patch1PinkRoles, this.state.patch1StackRole);
    for (const mark of this.pinkAoeMarks) {
      mark.resolve(gTimer.getElapsed());
    }
    this.stackAoeMark?.resolve(gTimer.getElapsed());
    playSfx('stackAOE');
    // this.clearPatchMarks(this.state.patch1PinkRoles, this.state.patch1StackRole);
    this.emit('damageResolved', { patch: 1, events, stackInRange: stack.inRangeRoles });

    eventTimer.setTimeout(() => {
      applyHeal(this.characters);
      this.emit('heal', { amount: POST_PATCH_HEAL });
      this.startCleaveSequence();
    }, HEAL_DELAY);
  }

  private startCleaveSequence() {
    this.state.phase = 'cleaveSequence';
    this.state.cleaveIndex = 0;
    this.emit('phaseChange', 'cleaveSequence');
    eventTimer.setTimeout(() => this.executeCleave(0), CLEAVE_START_DELAY);
  }

  private executeCleave(index: number) {
    if (index >= this.state.clones.length) {
      return;
    }

    if (index === 1) {
      this.assignPatch2Marks();
    }

    const cloneData = this.state.clones[index];
    const clone = this.state.bossCleaveClones[index];
    const damagedNormal = getCleaveDamagedNormal(cloneData);
    const overlay = createCleaveOverlay(damagedNormal, this.scene);
    this.cleaveOverlays.push(overlay);
    playSfx('cloneCleave');
    clone.rush(() => {
      const events = resolveCleave(this.characters, damagedNormal);
      this.emit('damageResolved', { patch: 'cleave', index, events });

      eventTimer.setTimeout(() => {
        this.scene.remove(overlay);
        overlay.geometry.dispose();
        (overlay.material as THREE.Material).dispose();
        this.cleaveOverlays = this.cleaveOverlays.filter(o => o !== overlay);
      }, CLEAVE_OVERLAY_OFF_DELAY);

      if (index === this.state.clones.length - 1) {
        eventTimer.setTimeout(() => this.resolvePatch2(), RESOLVE_PATCH2_DELAY);
      }

      this.state.cleaveIndex = index + 1;
      eventTimer.setTimeout(() => this.executeCleave(index + 1), CLEAVE_INTERVAL - CLEAVE_DURATION);
    });
  }

  private assignPatch2Marks() {
    this.state.phase = 'markPatch2';
    this.state.patch2PinkRoles =
      this.state.patch1PinkRoles.length > 0
        ? this.characters.map(c => c.getRole()).filter(r => !this.state.patch1PinkRoles.includes(r))
        : [];

    const stackCandidates = this.state.patch1PinkRoles.filter(r => {
      const c = this.characters.find(ch => ch.getRole() === r);
      return c && !c.getIsDown();
    });
    this.state.patch2StackRole =
      stackCandidates[Math.floor(Math.random() * stackCandidates.length)] ?? null;

    for (const role of this.state.patch2PinkRoles) {
      const c = this.characters.find(ch => ch.getRole() === role);
      if (!c) continue;
      c.setMarkType('pink');
      // const mark = createPinkCircleMark();
      const mark = new PinkAoeMark(() =>
        this.pinkAoeMarks.splice(this.pinkAoeMarks.indexOf(mark), 1),
      );
      c.addEffect(mark.getEffect());
      this.pinkAoeMarks.push(mark);
      // this.markMeshes.set(`p2_${role}`, [mark]);
    }
    if (this.state.patch2StackRole) {
      const c = this.characters.find(ch => ch.getRole() === this.state.patch2StackRole);
      if (c && !c.getIsDown()) {
        c.setMarkType('stack');
        const mark = new StackAoeMark(() => (this.stackAoeMark = null));
        c.addEffect(mark.getEffect());
        this.stackAoeMark = mark;
        // this.markMeshes.set(`p2_${this.state.patch2StackRole}`, [mark]);
      }
    }

    this.emit('marksAssigned', {
      patch: 2,
      pink: this.state.patch2PinkRoles,
      stack: this.state.patch2StackRole,
    });
  }

  update(dt: number) {
    for (const clone of this.state.bossCleaveClones) {
      clone.update(dt);
    }
  }

  updateRender(now: number, alpha: number) {
    for (const clone of this.state.bossCleaveClones) {
      clone.updateRender(alpha);
    }
    for (const mark of this.pinkAoeMarks) {
      mark.updateRender(now);
    }
    this.stackAoeMark?.updateRender(now);
  }

  private resolvePatch2() {
    this.state.phase = 'resolvePatch2';
    const events: DamageEvent[] = [];
    events.push(...resolvePinkAoE(this.characters, this.state.patch2PinkRoles));
    const stack = resolveStack(this.characters, this.state.patch2StackRole);
    events.push(...stack.events);
    for (const mark of this.pinkAoeMarks) {
      mark.resolve(gTimer.getElapsed());
    }
    this.stackAoeMark?.resolve(gTimer.getElapsed());
    playSfx('stackAOE');
    this.emit('damageResolved', { patch: 2, events, stackInRange: stack.inRangeRoles });

    this.state.phase = 'ending';
    eventTimer.setTimeout(() => {
      this.state.phase = 'complete';
      this.emit('phaseChange', 'complete');
    }, END_DELAY);
  }

  isStackRole(role: PartyRoleName, patch: 1 | 2): boolean {
    return patch === 1 ? role === this.state.patch1StackRole : role === this.state.patch2StackRole;
  }

  isPinkRole(role: PartyRoleName, patch: 1 | 2): boolean {
    return patch === 1
      ? this.state.patch1PinkRoles.includes(role)
      : this.state.patch2PinkRoles.includes(role);
  }

  getActivePatch(): 1 | 2 | null {
    if (this.state.phase === 'markPatch1' || this.state.phase === 'resolvePatch1') return 1;
    if (
      this.state.phase === 'markPatch2' ||
      this.state.phase === 'resolvePatch2' ||
      this.state.phase === 'cleaveSequence'
    ) {
      if (this.state.patch2PinkRoles.length > 0 && this.state.cleaveIndex >= 1) return 2;
      if (this.state.phase !== 'cleaveSequence') return 2;
      return this.state.cleaveIndex >= 1 ? 2 : 1;
    }
    return null;
  }

  destroy() {
    this.reset();
    this.callbacks = [];
    this.characters = [];
  }
}
