import { playSfx } from '../audio/audioManager.ts';
import { gTimer } from '../events/eventTimer.ts';

export type SkillId = 1 | 2 | 3 | 4;
export type AbilityId = 1 | 2;

export type AttackAction = 'skill1' | 'skill2' | 'skill3' | 'skill4' | 'ability1' | 'ability2';

export interface SkillStats {
  score: number;
  combo: number;
  maxCombo: number;
  skillsUsed: number;
  comboBonusPoints: number;
}

export interface AbilityUiSlot {
  enabled: boolean;
  highlighted: boolean;
  cdProgress: number;
  cdActive: boolean;
}

export interface SkillUiState {
  combo: number;
  nextSkill: SkillId;
  gcdProgress: number;
  gcdActive: boolean;
  enabled: boolean;
  advancedMode: boolean;
  ability1: AbilityUiSlot;
  ability2: AbilityUiSlot;
}

export type QueuedAction =
  | { kind: 'skill'; id: SkillId }
  | { kind: 'ability'; id: AbilityId };

type AbilityWindow =
  | { kind: 'none' }
  | { kind: 'after2' }
  | { kind: 'after3'; phase: 'both' | 'a1_done' | 'a2_done' }
  | { kind: 'after4'; phase: 'both' | 'a2_done' | 'a1_done' };

const GCD_SEC = 2.5;
const ABILITY_CD_SEC = 0.3;
const SYSTEM_LOCK_SEC = 0.5;
const BUFFER_SEC = 0.5;
const BASE_POINTS = 10;
const COMBO_BONUS: Record<SkillId, number> = {
  1: 0,
  2: 3,
  3: 5,
  4: 7,
};

export class SkillSystem {
  private enabled = false;
  private advancedMode = false;
  private gcdEndsAt = 0;
  private systemLockEndsAt = 0;
  private abilityCdEndsAt: Record<AbilityId, number> = { 1: 0, 2: 0 };
  private queuedAction: QueuedAction | null = null;
  private abilityWindow: AbilityWindow = { kind: 'none' };
  private stats: SkillStats = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    skillsUsed: 0,
    comboBonusPoints: 0,
  };
  private onUpdate: ((stats: SkillStats) => void) | null = null;
  private onPoints: ((points: number, isBonus: boolean) => void) | null = null;

  onStatsUpdate(cb: (stats: SkillStats) => void) {
    this.onUpdate = cb;
  }

  onPointsAwarded(cb: (points: number, isBonus: boolean) => void) {
    this.onPoints = cb;
  }

  setAdvancedMode(advanced: boolean) {
    this.advancedMode = advanced;
    if (!advanced) {
      this.abilityWindow = { kind: 'none' };
    }
  }

  isAdvancedMode(): boolean {
    return this.advancedMode;
  }

  start() {
    this.enabled = true;
    this.gcdEndsAt = 0;
    this.systemLockEndsAt = 0;
    this.abilityCdEndsAt = { 1: 0, 2: 0 };
    this.queuedAction = null;
    this.abilityWindow = { kind: 'none' };
    this.stats = {
      score: 0,
      combo: 0,
      maxCombo: 0,
      skillsUsed: 0,
      comboBonusPoints: 0,
    };
    this.notify();
  }

  stop() {
    this.enabled = false;
    this.gcdEndsAt = 0;
    this.systemLockEndsAt = 0;
    this.abilityCdEndsAt = { 1: 0, 2: 0 };
    this.queuedAction = null;
    this.abilityWindow = { kind: 'none' };
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  getStats(): SkillStats {
    return { ...this.stats };
  }

  /** 0 = ready, 1 = just started GCD; decreases toward 0 as GCD completes. */
  getGcdProgress(now: number): number {
    if (now >= this.gcdEndsAt) return 0;
    const remaining = this.gcdEndsAt - now;
    return Math.min(1, remaining / GCD_SEC);
  }

  isGcdActive(now: number): boolean {
    return now < this.gcdEndsAt;
  }

  private isSystemLockActive(now: number): boolean {
    return now < this.systemLockEndsAt;
  }

  private isAbilityCdActive(id: AbilityId, now: number): boolean {
    return now < this.abilityCdEndsAt[id];
  }

  private getAbilityCdProgress(id: AbilityId, now: number): number {
    const endsAt = this.abilityCdEndsAt[id];
    if (now >= endsAt) return 0;
    return Math.min(1, (endsAt - now) / ABILITY_CD_SEC);
  }

  private getGcdRemaining(now: number): number {
    return Math.max(0, this.gcdEndsAt - now);
  }

  private getSystemLockRemaining(now: number): number {
    return Math.max(0, this.systemLockEndsAt - now);
  }

  private isInSkillBufferWindow(now: number): boolean {
    return this.isGcdActive(now) && this.getGcdRemaining(now) <= BUFFER_SEC;
  }

  private isInSystemBufferWindow(now: number): boolean {
    return this.isSystemLockActive(now) && this.getSystemLockRemaining(now) <= BUFFER_SEC;
  }

  getNextSkill(): SkillId {
    const next = (this.stats.combo + 1) as SkillId;
    return next <= 4 ? next : 1;
  }

  private isAbilityEnabled(id: AbilityId): boolean {
    if (!this.advancedMode) return false;
    const w = this.abilityWindow;
    if (w.kind === 'none') return false;
    if (w.kind === 'after2') return id === 1;
    if (w.kind === 'after3') {
      if (w.phase === 'both') return true;
      if (w.phase === 'a1_done') return id === 2;
      if (w.phase === 'a2_done') return id === 1;
    }
    if (w.kind === 'after4') {
      if (w.phase === 'both') return true;
      if (w.phase === 'a2_done') return id === 1;
      if (w.phase === 'a1_done') return id === 2;
    }
    return false;
  }

  private isAbilityHighlighted(id: AbilityId): boolean {
    if (!this.advancedMode || !this.enabled) return false;
    const w = this.abilityWindow;
    if (w.kind === 'after2') return id === 1;
    if (w.kind === 'after3') {
      if (w.phase === 'both') return id === 1;
      if (w.phase === 'a1_done') return id === 2;
      return false;
    }
    if (w.kind === 'after4') {
      if (w.phase === 'both') return id === 2;
      if (w.phase === 'a2_done') return id === 1;
      return false;
    }
    return false;
  }

  private canExecuteSkillNow(now: number): boolean {
    return !this.isGcdActive(now) && !this.isSystemLockActive(now);
  }

  private canExecuteAbilityNow(id: AbilityId, now: number): boolean {
    return (
      this.advancedMode &&
      this.isAbilityEnabled(id) &&
      !this.isSystemLockActive(now) &&
      !this.isAbilityCdActive(id, now)
    );
  }

  private canQueueSkill(now: number): boolean {
    if (this.canExecuteSkillNow(now)) return false;
    const skillBlocking = this.isGcdActive(now) && !this.isInSkillBufferWindow(now);
    const systemBlocking = this.isSystemLockActive(now) && !this.isInSystemBufferWindow(now);
    return !skillBlocking && !systemBlocking;
  }

  private canQueueAbility(id: AbilityId, now: number): boolean {
    if (!this.advancedMode || !this.isAbilityEnabled(id)) return false;
    if (this.canExecuteAbilityNow(id, now)) return false;
    if (this.isAbilityCdActive(id, now)) return false;
    const systemBlocking = this.isSystemLockActive(now) && !this.isInSystemBufferWindow(now);
    return !systemBlocking;
  }

  getUiState(now: number): SkillUiState {
    const progress = this.getGcdProgress(now);
    const a1Progress = this.getAbilityCdProgress(1, now);
    const a2Progress = this.getAbilityCdProgress(2, now);
    return {
      combo: this.stats.combo,
      nextSkill: this.getNextSkill(),
      gcdProgress: progress,
      gcdActive: progress > 0,
      enabled: this.enabled,
      advancedMode: this.advancedMode,
      ability1: {
        enabled: this.enabled && this.isAbilityEnabled(1),
        highlighted: this.isAbilityHighlighted(1),
        cdProgress: a1Progress,
        cdActive: a1Progress > 0,
      },
      ability2: {
        enabled: this.enabled && this.isAbilityEnabled(2),
        highlighted: this.isAbilityHighlighted(2),
        cdProgress: a2Progress,
        cdActive: a2Progress > 0,
      },
    };
  }

  executeSkill(skill: SkillId): boolean {
    if (!this.enabled) return false;

    const now = gTimer.getElapsed();

    if (this.canExecuteSkillNow(now)) {
      this.queuedAction = null;
      this.executeSkillNow(skill, now);
      return true;
    }
    if (this.canQueueSkill(now)) {
      this.queuedAction = { kind: 'skill', id: skill };
    }
    return false;
  }

  executeAbility(ability: AbilityId): boolean {
    if (!this.enabled || !this.advancedMode) return false;

    const now = gTimer.getElapsed();

    if (this.canExecuteAbilityNow(ability, now)) {
      this.queuedAction = null;
      this.executeAbilityNow(ability, now);
      return true;
    }
    if (this.canQueueAbility(ability, now)) {
      this.queuedAction = { kind: 'ability', id: ability };
    }
    return false;
  }

  tick(): QueuedAction | null {
    if (!this.enabled || this.queuedAction === null) return null;

    const now = gTimer.getElapsed();

    const queued = this.queuedAction;
    if (queued.kind === 'skill') {
      if (!this.canExecuteSkillNow(now)) return null;
      this.queuedAction = null;
      this.executeSkillNow(queued.id, now);
      return queued;
    }

    if (!this.canExecuteAbilityNow(queued.id, now)) {
      if (!this.isAbilityEnabled(queued.id) || !this.advancedMode) {
        this.queuedAction = null;
      }
      return null;
    }
    this.queuedAction = null;
    this.executeAbilityNow(queued.id, now);
    return queued;
  }

  private executeSkillNow(skill: SkillId, now: number) {
    playSfx('playerAttack');

    let points = BASE_POINTS;
    let bonus = 0;
    let inCombo = false;

    if (skill === 1) {
      this.stats.combo = 1;
      inCombo = true;
    } else if (this.stats.combo === skill - 1) {
      bonus = COMBO_BONUS[skill];
      points += bonus;
      inCombo = true;
      if (skill === 4) {
        this.stats.maxCombo = Math.max(this.stats.maxCombo, 4);
        this.stats.combo = 0;
      } else {
        this.stats.combo = skill;
      }
    } else {
      this.stats.combo = 0;
    }

    this.stats.score += points;
    this.stats.comboBonusPoints += bonus;
    this.stats.skillsUsed++;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.combo);
    this.onPoints?.(points, bonus > 0);

    this.gcdEndsAt = now + GCD_SEC;
    this.systemLockEndsAt = now + SYSTEM_LOCK_SEC;
    this.updateAbilityWindowAfterSkill(skill, inCombo);
    this.notify();
  }

  private executeAbilityNow(ability: AbilityId, now: number) {
    playSfx('playerAttack');

    const points = this.applyAbilityScore(ability);
    this.stats.score += points;
    this.stats.comboBonusPoints += points;
    if (points > 0) this.onPoints?.(points, points > 3);

    this.abilityCdEndsAt[ability] = now + ABILITY_CD_SEC;
    this.systemLockEndsAt = now + SYSTEM_LOCK_SEC;
    this.notify();
  }

  private updateAbilityWindowAfterSkill(skill: SkillId, inCombo: boolean) {
    if (!this.advancedMode) {
      this.abilityWindow = { kind: 'none' };
      return;
    }

    if (inCombo && skill === 2) {
      this.abilityWindow = { kind: 'after2' };
      return;
    }
    if (inCombo && skill === 3) {
      this.abilityWindow = { kind: 'after3', phase: 'both' };
      return;
    }
    if (inCombo && skill === 4) {
      this.abilityWindow = { kind: 'after4', phase: 'both' };
      return;
    }
    // Skill 1 or broken combo clears ability windows.
    this.abilityWindow = { kind: 'none' };
  }

  private applyAbilityScore(ability: AbilityId): number {
    const w = this.abilityWindow;

    if (w.kind === 'after2') {
      if (ability === 1) {
        this.abilityWindow = { kind: 'none' };
        return 5;
      }
      return 0;
    }

    if (w.kind === 'after3') {
      if (w.phase === 'both') {
        if (ability === 1) {
          this.abilityWindow = { kind: 'after3', phase: 'a1_done' };
          return 5;
        }
        if (ability === 2) {
          this.abilityWindow = { kind: 'after3', phase: 'a2_done' };
          return 3;
        }
      } else if (w.phase === 'a1_done' && ability === 2) {
        this.abilityWindow = { kind: 'none' };
        return 7;
      } else if (w.phase === 'a2_done' && ability === 1) {
        this.abilityWindow = { kind: 'none' };
        return 3;
      }
      return 0;
    }

    if (w.kind === 'after4') {
      if (w.phase === 'both') {
        if (ability === 2) {
          this.abilityWindow = { kind: 'after4', phase: 'a2_done' };
          return 5;
        }
        if (ability === 1) {
          this.abilityWindow = { kind: 'after4', phase: 'a1_done' };
          return 3;
        }
      } else if (w.phase === 'a2_done' && ability === 1) {
        this.abilityWindow = { kind: 'none' };
        return 7;
      } else if (w.phase === 'a1_done' && ability === 2) {
        this.abilityWindow = { kind: 'none' };
        return 3;
      }
      return 0;
    }

    return 0;
  }

  private notify() {
    this.onUpdate?.({ ...this.stats });
  }
}
