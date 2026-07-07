export interface RhythmStats {
  score: number;
  combo: number;
  maxCombo: number;
  perfectHits: number;
  goodHits: number;
  missPresses: number;
  missedBeats: number;
  totalBeats: number;
}

export class RhythmSystem {
  private beatInterval = 2000;
  private beatTimer: ReturnType<typeof setInterval> | null = null;
  private beats: HTMLDivElement[] = [];
  private rhythmBar: HTMLElement;
  private hitZone: HTMLElement;
  private enabled = false;
  private stats: RhythmStats = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfectHits: 0,
    goodHits: 0,
    missPresses: 0,
    missedBeats: 0,
    totalBeats: 0,
  };
  private onUpdate: ((stats: RhythmStats) => void) | null = null;
  private beatSpeed = 2;
  private animationFrame: number | null = null;

  constructor(rhythmBarId: string) {
    this.rhythmBar = document.getElementById(rhythmBarId)!;
    this.hitZone = this.rhythmBar.querySelector('.hitZone') as HTMLElement;
  }

  onStatsUpdate(cb: (stats: RhythmStats) => void) {
    this.onUpdate = cb;
  }

  start() {
    this.enabled = true;
    this.beatTimer = setInterval(() => this.spawnBeat(), this.beatInterval);
    this.animateBeats();
  }

  stop() {
    this.enabled = false;
    if (this.beatTimer) clearInterval(this.beatTimer);
    this.beatTimer = null;
    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
    for (const beat of this.beats) beat.remove();
    this.beats = [];
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  getStats(): RhythmStats {
    return { ...this.stats };
  }

  getAccuracy(): number {
    const hits = this.stats.perfectHits + this.stats.goodHits;
    const total = this.stats.totalBeats;
    if (total === 0) return 0;
    return Math.round((hits / total) * 100);
  }

  private spawnBeat() {
    if (!this.enabled) return;
    const beat = document.createElement('div');
    beat.className = 'beat';
    beat.style.left = '400px';
    beat.dataset.spawnTime = String(performance.now());
    this.rhythmBar.appendChild(beat);
    this.beats.push(beat);
    this.stats.totalBeats++;
    this.notify();
  }

  private animateBeats() {
    const hitZoneRect = this.hitZone.getBoundingClientRect();
    const hitCenter = hitZoneRect.left + hitZoneRect.width / 2;

    for (let i = this.beats.length - 1; i >= 0; i--) {
      const beat = this.beats[i];
      const left = parseFloat(beat.style.left || '400');
      const newLeft = left - this.beatSpeed;
      beat.style.left = `${newLeft}px`;

      if (newLeft < -30) {
        if (!beat.dataset.hit) {
          this.stats.missedBeats++;
          this.stats.combo = 0;
          this.stats.score = Math.max(0, this.stats.score - 2);
        }
        beat.remove();
        this.beats.splice(i, 1);
        this.notify();
      }

      const beatRect = beat.getBoundingClientRect();
      const beatCenter = beatRect.left + beatRect.width / 2;
      if (Math.abs(beatCenter - hitCenter) < 25) {
        beat.classList.add('active');
      } else {
        beat.classList.remove('active');
      }
    }

    this.animationFrame = requestAnimationFrame(() => this.animateBeats());
  }

  hitBeat(): 'perfect' | 'good' | 'miss' {
    if (!this.enabled) return 'miss';

    const hitZoneRect = this.hitZone.getBoundingClientRect();
    const hitCenter = hitZoneRect.left + hitZoneRect.width / 2;
    const now = performance.now();

    let bestBeat: HTMLDivElement | null = null;
    let bestDelta = Infinity;

    for (const beat of this.beats) {
      if (beat.dataset.hit) continue;
      const beatRect = beat.getBoundingClientRect();
      const beatCenter = beatRect.left + beatRect.width / 2;
      const delta = Math.abs(beatCenter - hitCenter);
      if (delta < bestDelta) {
        bestDelta = delta;
        bestBeat = beat;
      }
    }

    if (!bestBeat) {
      this.stats.missPresses++;
      this.stats.combo = 0;
      this.stats.score = Math.max(0, this.stats.score - 5);
      this.notify();
      return 'miss';
    }

    const spawnTime = parseFloat(bestBeat.dataset.spawnTime || '0');
    const timeDelta = Math.abs(now - spawnTime - 2000);

    bestBeat.dataset.hit = '1';
    bestBeat.classList.add('active');

    if (bestDelta <= 25 || timeDelta <= 80) {
      this.stats.perfectHits++;
      this.stats.combo++;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.combo);
      this.stats.score += 100;
      this.notify();
      return 'perfect';
    }
    if (bestDelta <= 50 || timeDelta <= 150) {
      this.stats.goodHits++;
      this.stats.combo++;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.combo);
      this.stats.score += 50;
      this.notify();
      return 'good';
    }

    this.stats.missPresses++;
    this.stats.combo = 0;
    this.stats.score = Math.max(0, this.stats.score - 5);
    this.notify();
    return 'miss';
  }

  private notify() {
    this.onUpdate?.(this.getStats());
  }
}
