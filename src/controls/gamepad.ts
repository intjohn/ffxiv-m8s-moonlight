export const GAMEPAD_BUTTON_NAME_ID_MAP = {
  A: 0,
  B: 1,
  X: 2,
  Y: 3,
  LB: 4,
  RB: 5,
  LT: 6,
  RT: 7,
  Minus: 8,
  Plus: 9,
  LS: 10,
  RS: 11,
  DUp: 12,
  DDown: 13,
  DLeft: 14,
  DRight: 15,
  Home: 16,
} as const;

export type GamepadButtonName = keyof typeof GAMEPAD_BUTTON_NAME_ID_MAP;
