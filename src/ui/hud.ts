import { MAX_HP } from '../constants.ts';
import type { RhythmStats } from '../rhythm/rhythmSystem.ts';

export class Hud {
  private scoreEl = document.getElementById('score')!;
  private comboEl = document.getElementById('combo')!;
  private healthEl = document.getElementById('health')!;
  private phaseEl = document.getElementById('phase')!;
  private countdownEl = document.getElementById('countdown')!;

  updateRhythm(stats: RhythmStats) {
    this.scoreEl.textContent = `Score: ${stats.score}`;
    this.comboEl.textContent = `Combo: ${stats.combo}`;
  }

  updateHealth(hp: number, role: string) {
    this.healthEl.textContent = `HP (${role}): ${hp} / ${MAX_HP}`;
  }

  updatePhase(phase: string) {
    this.phaseEl.textContent = `Phase: ${phase}`;
  }

  showCountdown(seconds: number) {
    this.countdownEl.style.display = 'block';
    this.countdownEl.textContent = String(seconds);
  }

  hideCountdown() {
    this.countdownEl.style.display = 'none';
  }
}
