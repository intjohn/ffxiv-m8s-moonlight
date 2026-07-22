import { ALL_ROLES, MAX_HP, type PartyRoleName } from '../constants.ts';
import type { SkillStats } from '../skills/skillSystem.ts';
import { gTimer } from '../events/eventTimer.ts';

interface PartyRowElements {
  row: HTMLDivElement;
  fill: HTMLDivElement;
  hpText: HTMLDivElement;
}

const SCORE_COUNT_ANIME_DURATION = 0.35;

export class Hud {
  private scoreValueEl = document.getElementById('scoreValue')!;
  private healthEl = document.getElementById('health')!;
  private phaseEl = document.getElementById('phase')!;
  private countdownEl = document.getElementById('countdown')!;
  private partyListEl = document.getElementById('partyList')!;

  private partyRows = new Map<PartyRoleName, PartyRowElements>();
  private partyListInitialized = false;

  private displayedScore = 0;
  private targetScore = 0;
  private scoreAnimFrom = 0;
  private scoreAnimStart = 0;
  private scoreRafId = 0;

  updateSkills(stats: SkillStats) {
    if (stats.score === this.displayedScore && stats.score === this.targetScore) {
      return;
    }

    if (stats.score < this.displayedScore) {
      this.cancelScoreAnim();
      this.displayedScore = stats.score;
      this.targetScore = stats.score;
      this.scoreValueEl.textContent = String(stats.score);
      return;
    }

    this.targetScore = stats.score;
    this.scoreAnimFrom = this.displayedScore;
    this.scoreAnimStart = gTimer.getElapsed();
    if (!this.scoreRafId) {
      this.scoreRafId = requestAnimationFrame(() => this.tickScoreAnim());
    }
  }

  private tickScoreAnim() {
    const now = gTimer.getElapsed();
    const elapsed = now - this.scoreAnimStart;
    const t = Math.min(1, elapsed / SCORE_COUNT_ANIME_DURATION);
    const eased = 1 - (1 - t) ** 3;
    this.displayedScore = Math.round(
      this.scoreAnimFrom + (this.targetScore - this.scoreAnimFrom) * eased,
    );
    this.scoreValueEl.textContent = String(this.displayedScore);

    if (t < 1) {
      this.scoreRafId = requestAnimationFrame(() => this.tickScoreAnim());
      return;
    }

    this.displayedScore = this.targetScore;
    this.scoreValueEl.textContent = String(this.targetScore);
    this.scoreRafId = 0;
  }

  private cancelScoreAnim() {
    if (this.scoreRafId) {
      cancelAnimationFrame(this.scoreRafId);
      this.scoreRafId = 0;
    }
  }

  updateHealth(hp: number, role: string) {
    this.healthEl.textContent = `HP (${role}): ${hp} / ${MAX_HP}`;
  }

  updatePhase(phase: string) {
    this.phaseEl.textContent = `Phase: ${phase}`;
  }

  initPartyList(playerRole: PartyRoleName) {
    this.partyListEl.innerHTML = '';
    this.partyRows.clear();

    for (const role of ALL_ROLES) {
      const row = document.createElement('div');
      row.className = 'party-row';
      if (role === playerRole) {
        row.classList.add('is-player');
      }
      row.dataset.role = role;

      const main = document.createElement('div');
      main.className = 'party-row-main';

      const barWrap = document.createElement('div');
      barWrap.className = 'party-bar-wrap';

      const fill = document.createElement('div');
      fill.className = 'party-bar-fill';
      barWrap.appendChild(fill);

      const roleLabel = document.createElement('span');
      roleLabel.className = 'party-role';
      roleLabel.textContent = role;

      main.appendChild(barWrap);
      main.appendChild(roleLabel);

      const hpText = document.createElement('div');
      hpText.className = 'party-hp-text';
      hpText.textContent = `${MAX_HP} / ${MAX_HP}`;

      row.appendChild(main);
      row.appendChild(hpText);
      this.partyListEl.appendChild(row);

      this.partyRows.set(role, { row, fill, hpText });
    }

    this.partyListEl.style.display = 'block';
    this.partyListInitialized = true;
    this.reorderPartyList(playerRole);
  }

  updatePartyHealth(hpByRole: Record<PartyRoleName, number>, playerRole: PartyRoleName) {
    if (!this.partyListInitialized) {
      this.initPartyList(playerRole);
    }

    for (const role of ALL_ROLES) {
      const elements = this.partyRows.get(role);
      if (!elements) continue;

      const hp = hpByRole[role];
      const pct = Math.max(0, Math.min(100, (hp / MAX_HP) * 100));
      elements.fill.style.width = `${pct}%`;
      elements.hpText.textContent = `${hp} / ${MAX_HP}`;
    }

    this.reorderPartyList(playerRole);
  }

  hidePartyList() {
    this.partyListEl.style.display = 'none';
  }

  showPartyList() {
    if (this.partyListInitialized) {
      this.partyListEl.style.display = 'block';
    }
  }

  showCountdown(seconds: number) {
    this.countdownEl.style.display = 'block';
    this.countdownEl.textContent = String(seconds);
  }

  hideCountdown() {
    this.countdownEl.style.display = 'none';
  }

  private reorderPartyList(playerRole: PartyRoleName) {
    const order: PartyRoleName[] = [
      playerRole,
      ...ALL_ROLES.filter((role) => role !== playerRole),
    ];

    for (const role of order) {
      const elements = this.partyRows.get(role);
      if (elements) {
        this.partyListEl.appendChild(elements.row);
      }
    }
  }
}
