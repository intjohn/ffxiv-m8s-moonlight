import { gameEventSystem } from '@/events/gameEventSystem';
import { useScoreStore } from '@/store/scoreStore';

const MIN_SCORE_STEP = 1;
const SCORE_ANIMATION_DURATION = 1;

export class CounterAnimation {
  private score = 0;
  private newScore = 0;

  private cleanupScoreListener = () => {};

  constructor() {
    this.cleanupScoreListener = useScoreStore.subscribe(state => {
      this.newScore = state.score;
    });
  }

  destroy() {
    this.cleanupScoreListener();
  }

  // Unlimited FPS update for score's counter animation
  updateRender(delta: number) {
    if (this.newScore > this.score) {
      const scoreStep = Math.min(
        Math.max(MIN_SCORE_STEP, ((this.newScore - this.score) / SCORE_ANIMATION_DURATION) * delta),
        this.newScore - this.score,
      );
      this.score += scoreStep;
      gameEventSystem.emit('counterAnimationScore', { score: this.score });
    }
  }
}
