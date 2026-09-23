import { z } from 'zod';
import { isMacOS } from '@/utils/utils';
import { gamepadTriggerStateSchema } from '@/store/controlStore';
import { type GamepadButtonName } from './gamepad';

/* Bind slots */

const keyboardBindSlotSchemaV1 = z.enum([
  'up',
  'down',
  'left',
  'right',
  'upLeft',
  'upRight',
  'jump',
  'skill1',
  'skill2',
  'skill3',
  'skill4',
  'ability1',
  'ability2',
]);

const gamepadButtonBindSlotSchemaV1 = z.enum([
  'jump',
  'skill1',
  'skill2',
  'skill3',
  'skill4',
  'ability1',
  'ability2',
]);

const keyboardBindSlotSchemaV2 = z.enum([...keyboardBindSlotSchemaV1.options, 'sprint']);
const gamepadButtonBindSlotSchemaV2 = z.enum([...gamepadButtonBindSlotSchemaV1.options, 'sprint']);

const keyboardBindSlotSchema = z.enum([
  ...keyboardBindSlotSchemaV2.options,
  ...gamepadButtonBindSlotSchemaV2.options,
  'armLength',
]);
const gamepadButtonBindSlotSchema = z.enum([...gamepadButtonBindSlotSchemaV2.options, 'armLength']);

const gamepadToggleBindSlotSchema = z.enum(['southPawSticks']);

export type KeyboardBindSlot = z.infer<typeof keyboardBindSlotSchema>;
export type GamepadButtonBindSlot = z.infer<typeof gamepadButtonBindSlotSchema>;
export type GamepadToggleBindSlot = z.infer<typeof gamepadToggleBindSlotSchema>;

/* Bind codes */

const KEYBOARD_BIND_CODE_MODIFIER_LABEL_MAP = {
  S: 'Shift',
  M: isMacOS() ? 'Opt' : 'Alt',
  C: 'Ctrl',
  Cmd: 'Cmd',
} as const;

export const KEYBOARD_BIND_CODE_KEY_LABEL_MAP = {
  Digit1: '1',
  Digit2: '2',
  Digit3: '3',
  Digit4: '4',
  Digit5: '5',
  Digit6: '6',
  Digit7: '7',
  Digit8: '8',
  Digit9: '9',
  Digit0: '0',
  Minus: '-',
  Equal: '=',
  KeyQ: 'Q',
  KeyW: 'W',
  KeyE: 'E',
  KeyR: 'R',
  KeyT: 'T',
  KeyY: 'Y',
  KeyU: 'U',
  KeyI: 'I',
  KeyO: 'O',
  KeyP: 'P',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  KeyA: 'A',
  KeyS: 'S',
  KeyD: 'D',
  KeyF: 'F',
  KeyG: 'G',
  KeyH: 'H',
  KeyJ: 'J',
  KeyK: 'K',
  KeyL: 'L',
  Semicolon: ';',
  Quote: "'",
  KeyZ: 'Z',
  KeyX: 'X',
  KeyC: 'C',
  KeyV: 'V',
  KeyB: 'B',
  KeyN: 'N',
  KeyM: 'M',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Space: 'Space',
  Numpad1: 'Num1',
  Numpad2: 'Num2',
  Numpad3: 'Num3',
  Numpad4: 'Num4',
  Numpad5: 'Num5',
  Numpad6: 'Num6',
  Numpad7: 'Num7',
  Numpad8: 'Num8',
  Numpad9: 'Num9',
  Numpad0: 'Num0',
} as const;

type KeyboardBindCodeModifier = keyof typeof KEYBOARD_BIND_CODE_MODIFIER_LABEL_MAP;
type KeyboardBindCodeKey = keyof typeof KEYBOARD_BIND_CODE_KEY_LABEL_MAP;

const keyboardBindCodeModifierSchema = z.enum(
  Object.keys(KEYBOARD_BIND_CODE_MODIFIER_LABEL_MAP) as [
    KeyboardBindCodeModifier,
    ...KeyboardBindCodeModifier[],
  ],
);
const keyboardBindCodeKeySchema = z.enum(
  Object.keys(KEYBOARD_BIND_CODE_KEY_LABEL_MAP) as [KeyboardBindCodeKey, ...KeyboardBindCodeKey[]],
);

export const keyboardBindCodeSchema = z.object({
  modifier: keyboardBindCodeModifierSchema.or(z.literal('')),
  key: keyboardBindCodeKeySchema,
});

export type KeyboardBindCode = z.infer<typeof keyboardBindCodeSchema>;

/* Gamepad button bind codes */

const gamepadButtonBindCodeKeys = [
  'A',
  'B',
  'X',
  'Y',
  'DUp',
  'DDown',
  'DLeft',
  'DRight',
] as const satisfies readonly GamepadButtonName[];
export const gamepadButtonBindCodeKeySchema = z.enum(gamepadButtonBindCodeKeys);

export const gamepadButtonBindCodeSchema = z.object({
  key: gamepadButtonBindCodeKeySchema,
  trigger: gamepadTriggerStateSchema.or(z.literal('')),
});

const gamepadToggleBindCodeSchema = z.boolean();

export type GamepadButtonBindCode = z.infer<typeof gamepadButtonBindCodeSchema>;
export type GamepadButtonBindCodeKey = z.infer<typeof gamepadButtonBindCodeKeySchema>;

const GAMEPAD_BUTTON_BIND_CODE_KEY_LABEL_MAP = {
  A: 'A',
  B: 'B',
  X: 'X',
  Y: 'Y',
  DUp: 'D↑',
  DDown: 'D↓',
  DLeft: 'D←',
  DRight: 'D→',
} as const satisfies Record<GamepadButtonBindCodeKey, string>;

export type GamepadToggleBindCode = z.infer<typeof gamepadToggleBindCodeSchema>;

/* Bind data schemas */

const keyboardBindPrototypeSchemaV1 = z.record(keyboardBindSlotSchemaV1, keyboardBindCodeSchema);
const keyboardBindPrototypeSchemaV2 = z.record(keyboardBindSlotSchemaV2, keyboardBindCodeSchema);

const keyboardBindPrototypeSchema = z.record(keyboardBindSlotSchema, keyboardBindCodeSchema);

const gamepadButtonBindPrototypeSchemaV1 = z.record(
  gamepadButtonBindSlotSchemaV1,
  gamepadButtonBindCodeSchema,
);
const gamepadButtonBindPrototypeSchemaV2 = z.record(
  gamepadButtonBindSlotSchemaV2,
  gamepadButtonBindCodeSchema,
);

const gamepadButtonBindPrototypeSchema = z.record(
  gamepadButtonBindSlotSchema,
  gamepadButtonBindCodeSchema,
);

const gamepadToggleBindPrototypeSchema = z.record(
  gamepadToggleBindSlotSchema,
  gamepadToggleBindCodeSchema,
);

const DEFAULT_KEYBOARD_BIND = {
  up: { modifier: '', key: 'KeyW' },
  down: { modifier: '', key: 'KeyS' },
  left: { modifier: '', key: 'KeyA' },
  right: { modifier: '', key: 'KeyD' },
  upLeft: { modifier: '', key: 'KeyQ' },
  upRight: { modifier: '', key: 'KeyE' },
  jump: { modifier: '', key: 'Space' },
  skill1: { modifier: '', key: 'Digit1' },
  skill2: { modifier: '', key: 'Digit2' },
  skill3: { modifier: '', key: 'Digit3' },
  skill4: { modifier: '', key: 'Digit4' },
  ability1: { modifier: '', key: 'Digit5' },
  ability2: { modifier: '', key: 'Digit6' },
  sprint: { modifier: '', key: 'Digit7' },
  armLength: { modifier: '', key: 'Digit8' },
} as const satisfies z.infer<typeof keyboardBindPrototypeSchema>;

const DEFAULT_GAMEPAD_BUTTON_BIND = {
  skill1: { key: 'X', trigger: '' },
  skill2: { key: 'Y', trigger: '' },
  skill3: { key: 'B', trigger: '' },
  skill4: { key: 'DUp', trigger: '' },
  ability1: { key: 'DDown', trigger: '' },
  ability2: { key: 'DLeft', trigger: '' },
  jump: { key: 'A', trigger: '' },
  sprint: { key: 'DRight', trigger: '' },
  armLength: { key: 'A', trigger: 'LT' },
} as const satisfies z.infer<typeof gamepadButtonBindPrototypeSchema>;

const DEFAULT_GAMEPAD_TOGGLE_BIND = {
  southPawSticks: false,
} as const satisfies z.infer<typeof gamepadToggleBindPrototypeSchema>;

/* Migration functions */

function migrateBind<TOldSlot extends string, TNewSlot extends string, TCode>(
  oldBind: Record<TOldSlot, TCode>,
  defaultBind: Record<TNewSlot, TCode>,
  codeToString: (code: TCode) => string,
  cloneCode: (code: TCode) => TCode,
): Record<TNewSlot, TCode> {
  const used = new Set<string>();
  const candidates: Map<string, TCode> = new Map();
  const newBind = {} as Record<TNewSlot, TCode>;
  const newSlots: TNewSlot[] = [];

  for (const newSlot in defaultBind) {
    const oldCode = oldBind[newSlot as unknown as TOldSlot];
    if (oldCode) {
      // Copy the old code to new binding
      newBind[newSlot as TNewSlot] = cloneCode(oldCode);
      const oldCodeString = codeToString(oldCode);
      used.add(oldCodeString);
      if (candidates.has(oldCodeString)) {
        candidates.delete(oldCodeString);
      }
      const defaultCandidate = defaultBind[newSlot as TNewSlot];
      const defaultCandidateString = codeToString(defaultCandidate);
      if (!used.has(defaultCandidateString)) {
        candidates.set(defaultCandidateString, defaultCandidate);
      }
    } else {
      // Save the new slot for later
      newSlots.push(newSlot as TNewSlot);
      const defaultCandidate = defaultBind[newSlot as TNewSlot];
      const defaultCandidateString = codeToString(defaultCandidate);
      if (!used.has(defaultCandidateString)) {
        candidates.set(defaultCandidateString, defaultCandidate);
      }
    }
  }

  for (const newSlot of newSlots) {
    const defaultCandidate = defaultBind[newSlot as TNewSlot];
    const defaultCandidateString = codeToString(defaultCandidate);
    if (candidates.has(defaultCandidateString)) {
      newBind[newSlot as TNewSlot] = defaultCandidate;
      candidates.delete(defaultCandidateString);
    } else {
      const [anotherCandidateString, anotherCandidate] = candidates.entries().next().value!;
      newBind[newSlot as TNewSlot] = anotherCandidate;
      candidates.delete(anotherCandidateString);
    }
  }

  return newBind;
}

function keyboardCodeToString(code: KeyboardBindCode): string {
  return `${code.modifier}+${code.key}`;
}

function keyboardCodeToCopy(code: KeyboardBindCode): KeyboardBindCode {
  return { modifier: code.modifier, key: code.key };
}

function migrateKeyboardBind(
  bind:
    z.infer<typeof keyboardBindPrototypeSchemaV1> | z.infer<typeof keyboardBindPrototypeSchemaV2>,
): z.infer<typeof keyboardBindPrototypeSchema> {
  return migrateBind(bind, DEFAULT_KEYBOARD_BIND, keyboardCodeToString, keyboardCodeToCopy);
}

function gamepadButtonCodeToString(code: GamepadButtonBindCode): string {
  return `${code.key}+${code.trigger}`;
}

function gamepadButtonCodeToCopy(code: GamepadButtonBindCode): GamepadButtonBindCode {
  return { key: code.key, trigger: code.trigger };
}

function migrateGamepadButtonBind(
  bind:
    | z.infer<typeof gamepadButtonBindPrototypeSchemaV1>
    | z.infer<typeof gamepadButtonBindPrototypeSchemaV2>,
): z.infer<typeof gamepadButtonBindPrototypeSchema> {
  return migrateBind(
    bind,
    DEFAULT_GAMEPAD_BUTTON_BIND,
    gamepadButtonCodeToString,
    gamepadButtonCodeToCopy,
  );
}

/* Bind config schema */

const keyBindConfigSchema = z
  .object({
    keyboard: z.preprocess(data => {
      const v3 = keyboardBindPrototypeSchema.safeParse(data);
      if (v3.success) return v3.data;

      const v2 = keyboardBindPrototypeSchemaV2.safeParse(data);
      if (v2.success) return migrateKeyboardBind(v2.data);

      const v1 = keyboardBindPrototypeSchemaV1.safeParse(data);
      if (v1.success) return migrateKeyboardBind(v1.data);

      console.error('Invalid keyboard bind', data);
      return DEFAULT_KEYBOARD_BIND;
    }, keyboardBindPrototypeSchema),
    gamepad: z.object({
      button: z.preprocess(data => {
        const v3 = gamepadButtonBindPrototypeSchema.safeParse(data);
        if (v3.success) return v3.data;

        const v2 = gamepadButtonBindPrototypeSchemaV2.safeParse(data);
        if (v2.success) return migrateGamepadButtonBind(v2.data);

        const v1 = gamepadButtonBindPrototypeSchemaV1.safeParse(data);
        if (v1.success) return migrateGamepadButtonBind(v1.data);

        console.error('Invalid gamepad button bind', data);
        return DEFAULT_GAMEPAD_BUTTON_BIND;
      }, gamepadButtonBindPrototypeSchema),
      toggle: gamepadToggleBindPrototypeSchema.catch(DEFAULT_GAMEPAD_TOGGLE_BIND),
    }),
  })
  .catch({
    keyboard: DEFAULT_KEYBOARD_BIND,
    gamepad: {
      button: DEFAULT_GAMEPAD_BUTTON_BIND,
      toggle: DEFAULT_GAMEPAD_TOGGLE_BIND,
    },
  })
  .brand('KeyBindConfig');

/* Bind wrappers encapsulating the bind data */

let keyBindConfig: BindWrapper | null = null;

abstract class BaseBindWrapper<TSlot extends string, TCode> {
  protected abstract getDefaultBind(): Record<TSlot, TCode>;
  protected abstract isEqualBindCode(a: TCode, b: TCode): boolean;
  protected abstract isValidBindCode(code: TCode): boolean;
  protected abstract setBindCode(slot: TSlot, code: TCode): void;
  protected abstract getBindCodeLabel(code: TCode): string;
  protected abstract getBindCodeCopy(code: TCode): TCode;

  constructor(protected bind: Record<TSlot, TCode>) {}

  update(updateSlot: TSlot, updateCode: TCode) {
    const defaultBind = this.getDefaultBind();
    const candidates: TCode[] = [];
    const used: TCode[] = [];

    if (!this.isEqualBindCode(defaultBind[updateSlot], updateCode)) {
      candidates.push(defaultBind[updateSlot]);
    }
    used.push(updateCode);
    this.setBindCode(updateSlot, updateCode);

    Object.keys(defaultBind).forEach(slot => {
      if (slot !== updateSlot) {
        if (!used.find(c => this.isEqualBindCode(c, defaultBind[slot as TSlot]))) {
          candidates.push(defaultBind[slot as TSlot]);
        }
        let bindCode = this.bind[slot as TSlot];
        if (used.find(c => this.isEqualBindCode(c, bindCode)) || !this.isValidBindCode(bindCode)) {
          bindCode = candidates.pop()!;
        } else {
          const bindCodeInCandidates = candidates.findIndex(c => this.isEqualBindCode(c, bindCode));
          if (bindCodeInCandidates !== -1) {
            candidates.splice(bindCodeInCandidates, 1);
          }
        }
        used.push(bindCode);
        this.setBindCode(slot as TSlot, bindCode);
      }
    });

    return this;
  }

  getLabelMap(): Record<TSlot, string> {
    return Object.fromEntries(
      Object.entries(this.bind).map(([slot, code]) => [slot, this.getBindCodeLabel(code as TCode)]),
    ) as Record<TSlot, string>;
  }

  getBindSlot(code: TCode): TSlot | null {
    return Object.keys(this.bind).find(slot =>
      this.isEqualBindCode(this.bind[slot as TSlot], code),
    ) as TSlot | null;
  }

  getBindCode(slot: TSlot): TCode {
    return this.getBindCodeCopy(this.bind[slot]);
  }

  getBindCopy(): Record<TSlot, TCode> {
    return Object.fromEntries(
      Object.entries(this.bind).map(([slot, code]) => [slot, this.getBindCodeCopy(code as TCode)]),
    ) as Record<TSlot, TCode>;
  }
}

export class KeyboardBindWrapper extends BaseBindWrapper<KeyboardBindSlot, KeyboardBindCode> {
  protected getDefaultBind(): Record<KeyboardBindSlot, KeyboardBindCode> {
    return DEFAULT_KEYBOARD_BIND;
  }
  protected isEqualBindCode(a: KeyboardBindCode, b: KeyboardBindCode): boolean {
    return a.modifier === b.modifier && a.key === b.key;
  }
  protected isValidBindCode(code: KeyboardBindCode): boolean {
    return keyboardBindCodeSchema.safeParse(code).success;
  }
  protected setBindCode(slot: KeyboardBindSlot, code: KeyboardBindCode): void {
    this.bind[slot].modifier = code.modifier;
    this.bind[slot].key = code.key;
  }
  protected getBindCodeLabel(code: KeyboardBindCode): string {
    const { modifier, key } = code;
    const prefix = modifier ? `${KEYBOARD_BIND_CODE_MODIFIER_LABEL_MAP[modifier]} + ` : '';
    const keyLabel = KEYBOARD_BIND_CODE_KEY_LABEL_MAP[key];
    return `${prefix}${keyLabel}`;
  }
  protected getBindCodeCopy(code: KeyboardBindCode): KeyboardBindCode {
    return { modifier: code.modifier, key: code.key };
  }
}

export class GamepadButtonBindWrapper extends BaseBindWrapper<
  GamepadButtonBindSlot,
  GamepadButtonBindCode
> {
  protected getDefaultBind(): Record<GamepadButtonBindSlot, GamepadButtonBindCode> {
    return DEFAULT_GAMEPAD_BUTTON_BIND;
  }
  protected isEqualBindCode(a: GamepadButtonBindCode, b: GamepadButtonBindCode): boolean {
    return a.key === b.key && a.trigger === b.trigger;
  }
  protected isValidBindCode(code: GamepadButtonBindCode): boolean {
    return gamepadButtonBindCodeSchema.safeParse(code).success;
  }
  protected setBindCode(slot: GamepadButtonBindSlot, code: GamepadButtonBindCode): void {
    this.bind[slot].key = code.key;
    this.bind[slot].trigger = code.trigger;
  }
  protected getBindCodeLabel(code: GamepadButtonBindCode): string {
    const { key, trigger } = code;
    const base = GAMEPAD_BUTTON_BIND_CODE_KEY_LABEL_MAP[key];
    const prefix = trigger ? `${trigger}-` : '';
    return `${prefix}${base}`;
  }
  protected getBindCodeCopy(code: GamepadButtonBindCode): GamepadButtonBindCode {
    return { key: code.key, trigger: code.trigger };
  }
}

export class GamepadToggleBindWrapper extends BaseBindWrapper<
  GamepadToggleBindSlot,
  GamepadToggleBindCode
> {
  protected getDefaultBind(): Record<GamepadToggleBindSlot, GamepadToggleBindCode> {
    return DEFAULT_GAMEPAD_TOGGLE_BIND;
  }
  protected isEqualBindCode(a: GamepadToggleBindCode, b: GamepadToggleBindCode): boolean {
    return a === b;
  }
  protected isValidBindCode(code: GamepadToggleBindCode): boolean {
    return gamepadToggleBindCodeSchema.safeParse(code).success;
  }
  protected setBindCode(slot: GamepadToggleBindSlot, code: GamepadToggleBindCode): void {
    this.bind[slot] = code;
  }
  protected getBindCodeLabel(code: GamepadToggleBindCode): string {
    return code ? 'True' : 'False'; // Might be useless for toggling
  }
  protected getBindCodeCopy(code: GamepadToggleBindCode): GamepadToggleBindCode {
    return code;
  }
}

/* External APIs */

export type BindWrapper = {
  keyboard: KeyboardBindWrapper;
  gamepad: {
    button: GamepadButtonBindWrapper;
    toggle: GamepadToggleBindWrapper;
  };
};

const LOCAL_STORAGE_KEY = 'keyBindConfig';

function _loadKeyBindConfig(): BindWrapper {
  const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!stored) {
    return {
      keyboard: new KeyboardBindWrapper(DEFAULT_KEYBOARD_BIND),
      gamepad: {
        button: new GamepadButtonBindWrapper(DEFAULT_GAMEPAD_BUTTON_BIND),
        toggle: new GamepadToggleBindWrapper(DEFAULT_GAMEPAD_TOGGLE_BIND),
      },
    };
  }

  try {
    const parsed = keyBindConfigSchema.parse(JSON.parse(stored));
    return {
      keyboard: new KeyboardBindWrapper(parsed.keyboard),
      gamepad: {
        button: new GamepadButtonBindWrapper(parsed.gamepad.button),
        toggle: new GamepadToggleBindWrapper(parsed.gamepad.toggle),
      },
    };
  } catch (error) {
    console.error('Invalid key bind config', error);
    return {
      keyboard: new KeyboardBindWrapper(DEFAULT_KEYBOARD_BIND),
      gamepad: {
        button: new GamepadButtonBindWrapper(DEFAULT_GAMEPAD_BUTTON_BIND),
        toggle: new GamepadToggleBindWrapper(DEFAULT_GAMEPAD_TOGGLE_BIND),
      },
    };
  }
}

export function loadKeyBindConfig(): BindWrapper {
  if (!keyBindConfig) {
    keyBindConfig = _loadKeyBindConfig();
  }
  return keyBindConfig;
}

export function saveKeyBindConfig(bind: BindWrapper) {
  try {
    const newBind = keyBindConfigSchema.parse({
      keyboard: bind.keyboard.getBindCopy(),
      gamepad: {
        button: bind.gamepad.button.getBindCopy(),
        toggle: bind.gamepad.toggle.getBindCopy(),
      },
    });
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newBind));
  } catch (error) {
    console.error('Invalid key bind config', error);
  }
}
