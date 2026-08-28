import type { AllAction } from '@/skills/actions.ts';
import { create } from 'zustand';

type ActionState = {
  isReady: boolean;
  isHighlighted: boolean;
};

type SkillStoreState = {
  prevCombo: AllAction | null;
  prevAbility: AllAction | null;
  nextCombo: AllAction[];
  abilitiesReady: AllAction[];
  abilitiesHighlighted: AllAction[];
  actionStates: Record<AllAction, ActionState>;
};

type SkillStoreActions = {
  setPrevCombo: (value: AllAction | null) => void;
  setPrevAbility: (value: AllAction | null) => void;
  setNextCombo: (value: AllAction[] | ((prev: AllAction[]) => AllAction[])) => void;
  setAbilitiesReady: (value: AllAction[] | ((prev: AllAction[]) => AllAction[])) => void;
  setAbilitiesHighlighted: (value: AllAction[] | ((prev: AllAction[]) => AllAction[])) => void;
  setActionReady: (actionId: AllAction, value: boolean) => void;
  setActionHighlighted: (actionId: AllAction, value: boolean) => void;
};

type SkillStore = SkillStoreState & SkillStoreActions;

export const useSkillStore = create<SkillStore>(set => ({
  prevCombo: null,
  prevAbility: null,
  nextCombo: [],
  abilitiesReady: [],
  abilitiesHighlighted: [],
  actionStates: {
    skill1: {
      isReady: true,
      isHighlighted: false,
    },
    skill2: {
      isReady: true,
      isHighlighted: false,
    },
    skill3: {
      isReady: true,
      isHighlighted: false,
    },
    skill4: {
      isReady: true,
      isHighlighted: false,
    },
    ability1: {
      isReady: false,
      isHighlighted: false,
    },
    ability2: {
      isReady: false,
      isHighlighted: false,
    },
    sprint: {
      isReady: true,
      isHighlighted: false,
    },
  },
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
  setActionReady: (actionId: AllAction, value: boolean) =>
    set(state => ({
      actionStates: {
        ...state.actionStates,
        [actionId]: { ...state.actionStates[actionId], isReady: value },
      },
    })),
  setActionHighlighted: (actionId: AllAction, value: boolean) =>
    set(state => ({
      actionStates: {
        ...state.actionStates,
        [actionId]: { ...state.actionStates[actionId], isHighlighted: value },
      },
    })),
}));
