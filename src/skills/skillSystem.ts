import { playSkillExecuteSfx } from '../audio/sfx.ts';

export type SkillId = 1 | 2 | 3 | 4;

export interface SkillStats {
  score: number;
  combo: number;
  maxCombo: number;
  skillsUsed: number;
  comboBonusPoints: number;
}

export interface SkillUiState {
  combo: number;
  nextSkill: SkillId;
  gcdProgress: number;
  gcdActive: boolean;
  enabled: boolean;
}

const GCD_MS = 2500;
const BUFFER_MS = 500;
const BASE_POINTS = 10;
const COMBO_BONUS: Record<SkillId, number> = {
  1: 0,
  2: 3,
  3: 5,
  4: 7,
};

export class SkillSystem {
  private enabled = false;
  private gcdEndsAt = 0;
  private queuedSkill: SkillId | null = null;
  private stats: SkillStats = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    skillsUsed: 0,
    comboBonusPoints: 0,
  };
  private onUpdate: ((stats: SkillStats) => void) | null = null;

  onStatsUpdate(cb: (stats: SkillStats) => void) {
    this.onUpdate = cb;
  }

  start() {
    this.enabled = true;
    this.gcdEndsAt = 0;
    this.queuedSkill = null;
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
    this.queuedSkill = null;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  getStats(): SkillStats {
    return { ...this.stats };
  }

  /** 0 = ready, 1 = just started GCD; decreases toward 0 as GCD completes. */
  getGcdProgress(now = performance.now()): number {
    if (now >= this.gcdEndsAt) return 0;
    const remaining = this.gcdEndsAt - now;
    return Math.min(1, remaining / GCD_MS);
  }

  isGcdActive(now = performance.now()): boolean {
    return now < this.gcdEndsAt;
  }

  private getGcdRemaining(now: number): number {
    return Math.max(0, this.gcdEndsAt - now);
  }

  private isInBufferWindow(now = performance.now()): boolean {
    return this.isGcdActive(now) && this.getGcdRemaining(now) <= BUFFER_MS;
  }

  getNextSkill(): SkillId {
    const next = (this.stats.combo + 1) as SkillId;
    return next <= 4 ? next : 1;
  }

  getUiState(now = performance.now()): SkillUiState {
    const progress = this.getGcdProgress(now);
    return {
      combo: this.stats.combo,
      nextSkill: this.getNextSkill(),
      gcdProgress: progress,
      gcdActive: progress > 0,
      enabled: this.enabled,
    };
  }

  executeSkill(skill: SkillId): boolean {
    if (!this.enabled) return false;
    const now = performance.now();
    if (!this.isGcdActive(now)) {
      this.queuedSkill = null;
      this.executeSkillNow(skill, now);
      return true;
    }
    if (this.isInBufferWindow(now)) {
      this.queuedSkill = skill;
    }
    return false;
  }

  tick(now = performance.now()): SkillId | null {
    if (!this.enabled || this.queuedSkill === null || this.isGcdActive(now)) {
      return null;
    }
    const skill = this.queuedSkill;
    this.queuedSkill = null;
    this.executeSkillNow(skill, now);
    return skill;
  }

  private executeSkillNow(skill: SkillId, now: number) {
    playSkillExecuteSfx();

    let points = BASE_POINTS;
    let bonus = 0;

    if (skill === 1) {
      this.stats.combo = 1;
    } else if (this.stats.combo === skill - 1) {
      bonus = COMBO_BONUS[skill];
      points += bonus;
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

    this.gcdEndsAt = now + GCD_MS;
    this.notify();
  }

  private notify() {
    this.onUpdate?.({ ...this.stats });
  }
}
