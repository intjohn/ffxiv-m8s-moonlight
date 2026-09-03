import { create } from 'zustand';
import type { Fault } from '@/mechanisms/beckonMoonlight/faults';

type ScoreStoreState = {
  score: number;
  skillsCast: number;
  comboBreak: number;
  faults: Fault[];
};

type ScoreStoreActions = {
  setScore: (valueOrFn: number | ((prev: number) => number)) => void;
  setSkillsCast: (valueOrFn: number | ((prev: number) => number)) => void;
  setComboBreak: (valueOrFn: number | ((prev: number) => number)) => void;
  setFaults: (valueOrFn: Fault[] | ((prev: Fault[]) => Fault[])) => void;
  reset: () => void;
};

type ScoreStore = ScoreStoreState & ScoreStoreActions;

export const useScoreStore = create<ScoreStore>(set => ({
  score: 0,
  skillsCast: 0,
  comboBreak: 0,
  faults: [],
  setScore: valueOrFn => {
    set(state => ({ score: typeof valueOrFn === 'function' ? valueOrFn(state.score) : valueOrFn }));
  },
  setSkillsCast: valueOrFn => {
    set(state => ({
      skillsCast: typeof valueOrFn === 'function' ? valueOrFn(state.skillsCast) : valueOrFn,
    }));
  },
  setComboBreak: valueOrFn => {
    set(state => ({
      comboBreak: typeof valueOrFn === 'function' ? valueOrFn(state.comboBreak) : valueOrFn,
    }));
  },
  setFaults: valueOrFn => {
    set(state => ({
      faults: typeof valueOrFn === 'function' ? valueOrFn(state.faults) : valueOrFn,
    }));
  },
  reset: () => set({ score: 0, skillsCast: 0, comboBreak: 0, faults: [] }),
}));
