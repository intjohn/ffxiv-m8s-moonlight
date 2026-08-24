import type { KeyboardBindSlot, GamepadButtonBindSlot } from '@/controls/binding';

export type AttackAction = 'skill1' | 'skill2' | 'skill3' | 'skill4' | 'ability1' | 'ability2';
export type AllAction = AttackAction | 'jump';

export const KEYBOARD_BIND_SLOT_TO_ACTION = {
  skill1: 'skill1',
  skill2: 'skill2',
  skill3: 'skill3',
  skill4: 'skill4',
  ability1: 'ability1',
  ability2: 'ability2',
  jump: 'jump',
  up: undefined,
  down: undefined,
  left: undefined,
  right: undefined,
  upLeft: undefined,
  upRight: undefined,
} as const satisfies Record<KeyboardBindSlot, AllAction | undefined>;

export const GAMEPAD_BUTTON_BIND_SLOT_TO_ACTION = {
  skill1: 'skill1',
  skill2: 'skill2',
  skill3: 'skill3',
  skill4: 'skill4',
  ability1: 'ability1',
  ability2: 'ability2',
  jump: 'jump',
} as const satisfies Partial<Record<GamepadButtonBindSlot, AllAction>>;

type SkillMetadata = {
  type: 'skill';
  baseScore: number;
  comboBonus: number;
  prevCombo: AttackAction[];
  nextCombo: AttackAction[];
  makeReady: AttackAction[];
  makeHighlighted: AttackAction[];
};

type AbilityBonus = {
  prevCombo: AttackAction | null;
  prevAbility: AttackAction | null;
  bonus: number;
  makeHighlighted: AttackAction[];
};

type AbilityMetadata = {
  type: 'ability';
  baseScore: number;
  bonuses: AbilityBonus[];
};

export const ACTION_METADATA = {
  skill1: {
    type: 'skill',
    baseScore: 10,
    comboBonus: 0,
    prevCombo: [] as AttackAction[],
    nextCombo: ['skill2'] as AttackAction[],
    makeReady: [] as AttackAction[],
    makeHighlighted: [] as AttackAction[],
  },
  skill2: {
    type: 'skill',
    baseScore: 10,
    comboBonus: 3,
    prevCombo: ['skill1'] as AttackAction[],
    nextCombo: ['skill3'] as AttackAction[],
    makeReady: ['ability1'] as AttackAction[],
    makeHighlighted: ['ability1'] as AttackAction[],
  },
  skill3: {
    type: 'skill',
    baseScore: 10,
    comboBonus: 5,
    prevCombo: ['skill2'] as AttackAction[],
    nextCombo: ['skill4'] as AttackAction[],
    makeReady: ['ability1', 'ability2'] as AttackAction[],
    makeHighlighted: ['ability1'] as AttackAction[],
  },
  skill4: {
    type: 'skill',
    baseScore: 10,
    comboBonus: 7,
    prevCombo: ['skill3'] as AttackAction[],
    nextCombo: [] as AttackAction[],
    makeReady: ['ability1', 'ability2'] as AttackAction[],
    makeHighlighted: ['ability2'] as AttackAction[],
  },
  ability1: {
    type: 'ability',
    baseScore: 3,
    bonuses: [
      { prevCombo: 'skill2', prevAbility: null, bonus: 2, makeHighlighted: [] as AttackAction[] },
      {
        prevCombo: 'skill3',
        prevAbility: null,
        bonus: 2,
        makeHighlighted: ['ability2'] as AttackAction[],
      },
      {
        prevCombo: 'skill4',
        prevAbility: 'ability2',
        bonus: 4,
        makeHighlighted: [] as AttackAction[],
      },
    ] as AbilityBonus[],
  },
  ability2: {
    type: 'ability',
    baseScore: 3,
    bonuses: [
      {
        prevCombo: 'skill3',
        prevAbility: 'ability1',
        bonus: 4,
        makeHighlighted: [] as AttackAction[],
      },
      {
        prevCombo: 'skill4',
        prevAbility: null,
        bonus: 2,
        makeHighlighted: ['ability1'] as AttackAction[],
      },
    ],
  },
} as const satisfies Partial<Record<AllAction, SkillMetadata | AbilityMetadata>>;

export function isAttackAction(action: AllAction): action is AttackAction {
  return action.startsWith('skill') || action.startsWith('ability');
}
