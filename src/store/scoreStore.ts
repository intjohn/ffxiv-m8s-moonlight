import { create } from 'zustand';
import type { Fault } from '@/mechanics/faults';

type ScoreStoreState = {
  score: number;
  skillsCast: number;
  comboCast: number;
  faults: Fault[];
};

type ScoreStoreActions = {
  setScore: (valueOrFn: number | ((prev: number) => number)) => void;
  setSkillsCast: (valueOrFn: number | ((prev: number) => number)) => void;
  setComboCast: (valueOrFn: number | ((prev: number) => number)) => void;
  setFaults: (valueOrFn: Fault[] | ((prev: Fault[]) => Fault[])) => void;
};

type ScoreStore = ScoreStoreState & ScoreStoreActions;

export const useScoreStore = create<ScoreStore>((set,) => ({
  score: 0,
  skillsCast: 0,
  comboCast: 0,
  faults: [],
  setScore: (valueOrFn) => {
    set((state) => ({ score: typeof valueOrFn === 'function' ? valueOrFn(state.score) : valueOrFn }));
  },
  setSkillsCast: (valueOrFn) => {
    set((state) => ({ skillsCast: typeof valueOrFn === 'function' ? valueOrFn(state.skillsCast) : valueOrFn }));
  },
  setComboCast: (valueOrFn) => {
    set((state) => ({ comboCast: typeof valueOrFn === 'function' ? valueOrFn(state.comboCast) : valueOrFn }));
  },
  setFaults: (valueOrFn) => {
    set((state) => ({ faults: typeof valueOrFn === 'function' ? valueOrFn(state.faults) : valueOrFn }));
  },
}));
