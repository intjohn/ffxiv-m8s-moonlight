import type { AttackAction } from '@/skills/actions.ts';
import { create } from 'zustand';

type SkillStoreState = {
  prevCombo: AttackAction | null;
  prevAbility: AttackAction | null;
  nextCombo: AttackAction[];
  abilitiesReady: AttackAction[];
  abilitiesHighlighted: AttackAction[];
};

type SkillStoreActions = {
  setPrevCombo: (value: AttackAction | null) => void;
  setPrevAbility: (value: AttackAction | null) => void;
  setNextCombo: (value: AttackAction[] | ((prev: AttackAction[]) => AttackAction[])) => void;
  setAbilitiesReady: (value: AttackAction[] | ((prev: AttackAction[]) => AttackAction[])) => void;
  setAbilitiesHighlighted: (
    value: AttackAction[] | ((prev: AttackAction[]) => AttackAction[]),
  ) => void;
};

type SkillStore = SkillStoreState & SkillStoreActions;

export const useSkillStore = create<SkillStore>(set => ({
  prevCombo: null,
  prevAbility: null,
  nextCombo: [],
  abilitiesReady: [],
  abilitiesHighlighted: [],
  setPrevCombo: value => set({ prevCombo: value }),
  setPrevAbility: value => set({ prevAbility: value }),
  setNextCombo: value =>
    set(state => ({ nextCombo: typeof value === 'function' ? value(state.nextCombo) : value })),
  setAbilitiesReady: value =>
    set(state => ({
      abilitiesReady: typeof value === 'function' ? value(state.abilitiesReady) : value,
    })),
  setAbilitiesHighlighted: value =>
    set(state => ({
      abilitiesHighlighted: typeof value === 'function' ? value(state.abilitiesHighlighted) : value,
    })),
}));
