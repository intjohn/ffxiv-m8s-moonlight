import { create } from 'zustand';
import { z } from 'zod';

// Trigger state,
// '' as not triggered,
// 'LT' as left triggered,
// 'RT' as right triggered,
// determined by pressing on LT/RT buttons and the trigger mode
export const gamepadTriggerStateSchema = z.enum(['', 'LT', 'RT']);
export type GamepadTriggerState = z.infer<typeof gamepadTriggerStateSchema>;

type ControlStoreState = {
  gamepadTriggerState: GamepadTriggerState;
};

type ControlStoreActions = {
  setGamepadTriggerState: (
    valueOrFn: GamepadTriggerState | ((prev: GamepadTriggerState) => GamepadTriggerState),
  ) => void;
  reset: () => void;
};

type ControlStore = ControlStoreState & ControlStoreActions;

export const useControlStore = create<ControlStore>((set, get) => ({
  gamepadTriggerState: '',
  setGamepadTriggerState: valueOrFn =>
    set({
      gamepadTriggerState:
        typeof valueOrFn === 'function' ? valueOrFn(get().gamepadTriggerState) : valueOrFn,
    }),
  reset: () => set({ gamepadTriggerState: '' }),
}));
