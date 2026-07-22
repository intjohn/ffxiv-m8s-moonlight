import * as THREE from 'three';
import type { Character } from '../character/character.ts';
import {
  DPS_ROLES,
  POST_PATCH_HEAL,
  TANK_HEALER_ROLES,
  type Cardinal,
  type PartyRoleName,
  type SwordSide,
} from '../constants.ts';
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
import {
  animateCloneRush,
  BOSS_CLONE_MESH_SCALE,
  createBossCloneMesh,
  createCleaveOverlay,
  fadeOutCloneMesh,
  getCleaveDamagedNormal,
} from './cleave.ts';
import { createPinkCircleMark, createStackMark, updateStackMark } from '../scene/arena.ts';
import {
  playPinkResolveFlash,
  playStackResolveExplosion,
} from '../scene/aoeResolveVfx.ts';
import { playSfx } from '../audio/audioManager.ts';
import {
  CLEAVE_DURATION,
  CLEAVE_INTERVAL,
  CLEAVE_START_DELAY,
  CLONE_FADE_DURATION,
  CLONE_SPAWN_DURATION,
  CLONE_SPAWN_INTERVAL,
  END_DELAY,
  HEAL_DELAY,
  MARK_PATCH1_DELAY,
  RESOLVE_PATCH1_DELAY,
  RESOLVE_PATCH2_DELAY,
} from './timing.ts';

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

export interface MechanicState {
  phase: MechanicPhase;
  clones: CloneData[];
  cloneMeshes: THREE.Group[];
  patch1PinkRoles: PartyRoleName[];
  patch1StackRole: PartyRoleName | null;
  patch2PinkRoles: PartyRoleName[];
  patch2StackRole: PartyRoleName | null;
  safeHalf: SafeHalfInfo | null;
  cleaveIndex: number;
  patch1Group: 'dps' | 'tankHealer';
}

export type MechanicCallback = (event: string, data?: unknown) => void;

export class BeckonMoonlightMechanic {
  private state: MechanicState;
  private characters: Character[] = [];
  private scene: THREE.Scene;
  private callbacks: MechanicCallback[] = [];
  private timers: ReturnType<typeof setTimeout>[] = [];
  private markMeshes = new Map<string, THREE.Object3D[]>();
  private cleaveOverlays: THREE.Mesh[] = [];
  private spawnDirection = 1;
  private spawnStartCardinal = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.state = this.createInitialState();
  }

  private createInitialState(): MechanicState {
    return {
      phase: 'countdown',
      clones: [],
      cloneMeshes: [],
      patch1PinkRoles: [],
      patch1StackRole: null,
      patch2PinkRoles: [],
      patch2StackRole: null,
      safeHalf: null,
      cleaveIndex: 0,
      patch1Group: Math.random() < 0.5 ? 'dps' : 'tankHealer',
    };
  }

  onEvent(cb: MechanicCallback) {
    this.callbacks.push(cb);
  }

  private emit(event: string, data?: unknown) {
    this.callbacks.forEach((cb) => cb(event, data));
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
    this.timers.forEach(clearTimeout);
    this.timers = [];
    for (const meshes of this.markMeshes.values()) {
      meshes.forEach((m) => m.parent?.remove(m));
    }
    this.markMeshes.clear();
    for (const overlay of this.cleaveOverlays) {
      this.scene.remove(overlay);
      overlay.geometry.dispose();
      (overlay.material as THREE.Material).dispose();
    }
    this.cleaveOverlays = [];
    for (const mesh of this.state.cloneMeshes) {
      this.scene.remove(mesh);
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
      const timer = setTimeout(() => this.spawnClone(i), i * CLONE_SPAWN_INTERVAL);
      this.timers.push(timer);
    }
    const arrivalTimer = setTimeout(() => {
      this.onAllClonesArrived();
    }, 3 * CLONE_SPAWN_INTERVAL + CLONE_SPAWN_DURATION);
    this.timers.push(arrivalTimer);
  }

  private spawnClone(index: number) {
    const cardinalIndex = (this.spawnStartCardinal + index * this.spawnDirection + 8) % 4;
    const cardinal = getCardinalFromIndex(cardinalIndex);
    const swordSide: SwordSide = Math.random() < 0.5 ? 'left' : 'right';

    const cloneData: CloneData = { cardinal, swordSide, spawnIndex: index };
    this.state.clones.push(cloneData);

    const mesh = createBossCloneMesh(swordSide);
    const startPos = { x: 0, z: 0 };
    mesh.position.set(startPos.x, 0, startPos.z);
    this.scene.add(mesh);
    this.state.cloneMeshes.push(mesh);

    const targetPos = this.getCardinalPos(cardinal);
    const startTime = performance.now();

    const animate = () => {
      const t = Math.min((performance.now() - startTime) / CLONE_SPAWN_DURATION, 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      mesh.position.x = targetPos.x * eased;
      mesh.position.z = targetPos.z * eased;
      mesh.lookAt(0, 0, 0);
      mesh.scale.setScalar(BOSS_CLONE_MESH_SCALE * (0.5 + eased * 0.5));
      if (t < 1) requestAnimationFrame(animate);
    };
    animate();

    this.emit('cloneSpawned', { index, cardinal, swordSide });
  }

  private getCardinalPos(cardinal: Cardinal) {
    const map: Record<Cardinal, { x: number; z: number }> = {
      N: { x: 0, z: -13.3 },
      E: { x: 13.3, z: 0 },
      S: { x: 0, z: 13.3 },
      W: { x: -13.3, z: 0 },
    };
    return map[cardinal];
  }

  private onAllClonesArrived() {
    this.state.phase = 'markPatch1';
    this.emit('phaseChange', 'markPatch1');

    const group = this.state.patch1Group === 'dps' ? DPS_ROLES : TANK_HEALER_ROLES;
    const otherGroup = this.state.patch1Group === 'dps' ? TANK_HEALER_ROLES : DPS_ROLES;

    this.state.patch1PinkRoles = [...group];
    const stackCandidates = otherGroup.filter((r) => {
      const c = this.characters.find((ch) => ch.getRole() === r);
      return c && !c.getIsDown();
    });
    this.state.patch1StackRole = stackCandidates[Math.floor(Math.random() * stackCandidates.length)] ?? null;

    if (this.state.clones.length > 0) {
      this.state.safeHalf = getSafeHalfFromCleave(this.state.clones[0]);
    }

    const timer = setTimeout(() => this.assignPatch1Marks(), MARK_PATCH1_DELAY);
    this.timers.push(timer);
  }

  private assignPatch1Marks() {
    for (const role of this.state.patch1PinkRoles) {
      const c = this.characters.find((ch) => ch.getRole() === role);
      if (!c) continue;
      c.setMarkType('pink');
      const mark = createPinkCircleMark();
      c.addEffect(mark);
      this.markMeshes.set(role, [mark]);
    }
    if (this.state.patch1StackRole) {
      const c = this.characters.find((ch) => ch.getRole() === this.state.patch1StackRole);
      if (c && !c.getIsDown()) {
        c.setMarkType('stack');
        const mark = createStackMark();
        c.addEffect(mark);
        this.markMeshes.set(this.state.patch1StackRole, [mark]);
      }
    }

    this.emit('marksAssigned', { patch: 1, pink: this.state.patch1PinkRoles, stack: this.state.patch1StackRole });
    if (this.state.safeHalf) {
      this.emit('safeHalf', this.state.safeHalf);
    }

    this.startMarkBlink(this.state.patch1PinkRoles, this.state.patch1StackRole, RESOLVE_PATCH1_DELAY);

    const resolveTimer = setTimeout(() => this.resolvePatch1(), RESOLVE_PATCH1_DELAY);
    this.timers.push(resolveTimer);
  }

  private resolvePatch1() {
    this.state.phase = 'resolvePatch1';
    const events: DamageEvent[] = [];
    events.push(...resolvePinkAoE(this.characters, this.state.patch1PinkRoles));
    const stack = resolveStack(this.characters, this.state.patch1StackRole);
    events.push(...stack.events);
    this.playResolveVfx(this.state.patch1PinkRoles, this.state.patch1StackRole);
    this.clearPatchMarks(this.state.patch1PinkRoles, this.state.patch1StackRole);
    this.emit('damageResolved', { patch: 1, events, stackInRange: stack.inRangeRoles });

    const healTimer = setTimeout(() => {
      applyHeal(this.characters);
      this.emit('heal', { amount: POST_PATCH_HEAL });
      this.startCleaveSequence();
    }, HEAL_DELAY);
    this.timers.push(healTimer);
  }

  private startCleaveSequence() {
    this.state.phase = 'cleaveSequence';
    this.state.cleaveIndex = 0;
    this.emit('phaseChange', 'cleaveSequence');
    this.timers.push(setTimeout(() => this.executeCleave(0), CLEAVE_START_DELAY));
  }

  private executeCleave(index: number) {
    if (index >= this.state.clones.length) {
      return;
    }

    if (index === 1) {
      this.assignPatch2Marks();
    }

    const clone = this.state.clones[index];
    const mesh = this.state.cloneMeshes[index];
    const damagedNormal = getCleaveDamagedNormal(clone);
    const overlay = createCleaveOverlay(damagedNormal, this.scene);
    this.cleaveOverlays.push(overlay);
    playSfx('cloneCleave');

    animateCloneRush(mesh, clone.cardinal, CLEAVE_DURATION, () => {
      const events = resolveCleave(this.characters, damagedNormal);
      this.emit('damageResolved', { patch: 'cleave', index, events });

      fadeOutCloneMesh(mesh, CLONE_FADE_DURATION);

      setTimeout(() => {
        this.scene.remove(overlay);
        overlay.geometry.dispose();
        (overlay.material as THREE.Material).dispose();
        this.cleaveOverlays = this.cleaveOverlays.filter((o) => o !== overlay);
      }, 100);

      if (index === this.state.clones.length - 1) {
        this.timers.push(setTimeout(() => this.resolvePatch2(), RESOLVE_PATCH2_DELAY));
      }

      this.state.cleaveIndex = index + 1;
      const nextTimer = setTimeout(() => this.executeCleave(index + 1), CLEAVE_INTERVAL - CLEAVE_DURATION);
      this.timers.push(nextTimer);
    });
  }

  private assignPatch2Marks() {
    this.state.phase = 'markPatch2';
    this.state.patch2PinkRoles = this.state.patch1PinkRoles.length > 0
      ? this.characters
          .map((c) => c.getRole())
          .filter((r) => !this.state.patch1PinkRoles.includes(r))
      : [];

    const stackCandidates = this.state.patch1PinkRoles.filter((r) => {
      const c = this.characters.find((ch) => ch.getRole() === r);
      return c && !c.getIsDown();
    });
    this.state.patch2StackRole = stackCandidates[Math.floor(Math.random() * stackCandidates.length)] ?? null;

    for (const role of this.state.patch2PinkRoles) {
      const c = this.characters.find((ch) => ch.getRole() === role);
      if (!c) continue;
      c.setMarkType('pink');
      const mark = createPinkCircleMark();
      c.addEffect(mark);
      this.markMeshes.set(`p2_${role}`, [mark]);
    }
    if (this.state.patch2StackRole) {
      const c = this.characters.find((ch) => ch.getRole() === this.state.patch2StackRole);
      if (c && !c.getIsDown()) {
        c.setMarkType('stack');
        const mark = createStackMark();
        c.addEffect(mark);
        this.markMeshes.set(`p2_${this.state.patch2StackRole}`, [mark]);
      }
    }

    this.emit('marksAssigned', { patch: 2, pink: this.state.patch2PinkRoles, stack: this.state.patch2StackRole });
  }

  update(timeMs: number) {
    for (const [key, meshes] of this.markMeshes) {
      for (const mesh of meshes) {
        if (!(mesh instanceof THREE.Group) || !mesh.userData.isStackMark) continue;
        const role = key.startsWith('p2_') ? (key.slice(3) as PartyRoleName) : (key as PartyRoleName);
        const char = this.characters.find((c) => c.getRole() === role);
        if (!char) continue;
        updateStackMark(mesh, timeMs, char.getRotation());
      }
    }
  }

  private startMarkBlink(
    pinkRoles: PartyRoleName[],
    _stackRole: PartyRoleName | null,
    duration: number
  ) {
    const meshes: THREE.Object3D[] = [];
    for (const role of pinkRoles) {
      const m = this.markMeshes.get(role) ?? this.markMeshes.get(`p2_${role}`);
      if (m) meshes.push(...m);
    }

    const start = performance.now();
    const blink = () => {
      const elapsed = performance.now() - start;
      const urgency = elapsed / duration;
      const blinkRate = urgency > 0.7 ? 8 : 2;
      const opacity = 0.35 + Math.sin(elapsed * 0.01 * blinkRate * Math.PI) * 0.25;
      for (const mesh of meshes) {
        if (mesh instanceof THREE.Mesh && mesh.material) {
          const mat = mesh.material as THREE.MeshBasicMaterial;
          if ('opacity' in mat) mat.opacity = opacity;
        }
      }
      if (elapsed < duration) requestAnimationFrame(blink);
    };
    requestAnimationFrame(blink);
  }

  private resolvePatch2() {
    this.state.phase = 'resolvePatch2';
    const events: DamageEvent[] = [];
    events.push(...resolvePinkAoE(this.characters, this.state.patch2PinkRoles));
    const stack = resolveStack(this.characters, this.state.patch2StackRole);
    events.push(...stack.events);
    this.playResolveVfx(this.state.patch2PinkRoles, this.state.patch2StackRole);
    this.clearPatchMarks(this.state.patch2PinkRoles, this.state.patch2StackRole);
    this.emit('damageResolved', { patch: 2, events, stackInRange: stack.inRangeRoles });

    this.state.phase = 'ending';
    const endTimer = setTimeout(() => {
      this.state.phase = 'complete';
      this.emit('phaseChange', 'complete');
    }, END_DELAY);
    this.timers.push(endTimer);
  }

  private playResolveVfx(pinkRoles: PartyRoleName[], stackRole: PartyRoleName | null) {
    const pinkPositions: THREE.Vector3[] = [];
    for (const role of pinkRoles) {
      const c = this.characters.find((ch) => ch.getRole() === role);
      if (c) pinkPositions.push(c.getPosition());
    }
    playPinkResolveFlash(this.scene, pinkPositions);

    if (stackRole) {
      const stackChar = this.characters.find((ch) => ch.getRole() === stackRole);
      if (stackChar) {
        playStackResolveExplosion(this.scene, stackChar.getPosition());
      }
    }
  }

  private clearPatchMarks(pinkRoles: PartyRoleName[], stackRole: PartyRoleName | null) {
    for (const role of pinkRoles) {
      const meshes = this.markMeshes.get(role) ?? this.markMeshes.get(`p2_${role}`);
      meshes?.forEach((m) => m.parent?.remove(m));
      this.markMeshes.delete(role);
      this.markMeshes.delete(`p2_${role}`);
    }
    if (stackRole) {
      const meshes = this.markMeshes.get(stackRole) ?? this.markMeshes.get(`p2_${stackRole}`);
      meshes?.forEach((m) => m.parent?.remove(m));
      this.markMeshes.delete(stackRole);
      this.markMeshes.delete(`p2_${stackRole}`);
    }
  }

  isStackRole(role: PartyRoleName, patch: 1 | 2): boolean {
    return patch === 1
      ? role === this.state.patch1StackRole
      : role === this.state.patch2StackRole;
  }

  isPinkRole(role: PartyRoleName, patch: 1 | 2): boolean {
    return patch === 1
      ? this.state.patch1PinkRoles.includes(role)
      : this.state.patch2PinkRoles.includes(role);
  }

  getActivePatch(): 1 | 2 | null {
    if (this.state.phase === 'markPatch1' || this.state.phase === 'resolvePatch1') return 1;
    if (this.state.phase === 'markPatch2' || this.state.phase === 'resolvePatch2' || this.state.phase === 'cleaveSequence') {
      if (this.state.patch2PinkRoles.length > 0 && this.state.cleaveIndex >= 1) return 2;
      if (this.state.phase !== 'cleaveSequence') return 2;
      return this.state.cleaveIndex >= 1 ? 2 : 1;
    }
    return null;
  }
}
