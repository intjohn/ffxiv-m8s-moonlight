import { useControlStore } from './controlStore';
import { useGameStore } from './gameStore';
import { useScoreStore } from './scoreStore';
import { useSkillStore } from './skillStore';

/** Reset per-run HUD/score/skill state. Persisted settings are left unchanged. */
export function resetGameSession() {
  useScoreStore.getState().reset();
  useSkillStore.getState().reset();
  useGameStore.getState().resetSession();
  useControlStore.getState().reset();
}
