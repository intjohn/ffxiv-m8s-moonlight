import { describe, expect, it } from 'vitest';
import { keyBindConfigSchema } from './binding';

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
} as const;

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
} as const;

type KeyboardCode = { modifier: string; key: string };
type GamepadButtonCode = { key: string; trigger: string };

function keyboardBind(
  overrides: Record<string, KeyboardCode> = {},
  omit: readonly string[] = [],
): Record<string, KeyboardCode> {
  const bind: Record<string, KeyboardCode> = { ...DEFAULT_KEYBOARD_BIND, ...overrides };
  for (const slot of omit) delete bind[slot];
  return bind;
}

function gamepadButtonBind(
  overrides: Record<string, GamepadButtonCode> = {},
  omit: readonly string[] = [],
): Record<string, GamepadButtonCode> {
  const bind: Record<string, GamepadButtonCode> = { ...DEFAULT_GAMEPAD_BUTTON_BIND, ...overrides };
  for (const slot of omit) delete bind[slot];
  return bind;
}

function bindConfig(keyboard: object, button: object, southPawSticks = false) {
  return {
    keyboard,
    gamepad: {
      button,
      toggle: { southPawSticks },
    },
  };
}

const defaultConfig = bindConfig(keyboardBind(), gamepadButtonBind());

describe('keyBindConfigSchema', () => {
  it('keeps a complete config, including duplicate codes', () => {
    const config = bindConfig(
      keyboardBind({
        up: { modifier: 'S', key: 'KeyW' },
        skill1: { modifier: '', key: 'Digit9' },
        skill2: { modifier: '', key: 'Digit9' },
        armLength: { modifier: 'Cmd', key: 'KeyZ' },
      }),
      gamepadButtonBind({
        jump: { key: 'A', trigger: 'RT' },
        armLength: { key: 'B', trigger: 'LT' },
      }),
      true,
    );

    expect(keyBindConfigSchema.parse(config)).toEqual(config);
  });

  it('strips unknown fields and still accepts the slot', () => {
    const parsed = keyBindConfigSchema.parse(
      bindConfig(
        {
          ...keyboardBind(),
          skill1: { modifier: '', key: 'Digit1', extra: true },
          removedSkill: { modifier: '', key: 'KeyZ' },
        },
        {
          ...gamepadButtonBind(),
          jump: { key: 'A', trigger: '', extra: true },
          removedSkill: { key: 'X', trigger: '' },
        },
      ),
    );

    expect(parsed).toEqual(defaultConfig);
  });

  it('fills sprint and armLength when loading a v1 config', () => {
    const parsed = keyBindConfigSchema.parse(
      bindConfig(
        keyboardBind(
          {
            up: { modifier: 'S', key: 'KeyW' },
            skill4: { modifier: '', key: 'KeyF' },
          },
          ['sprint', 'armLength'],
        ),
        gamepadButtonBind({ jump: { key: 'A', trigger: 'RT' } }, ['sprint', 'armLength']),
        true,
      ),
    );

    expect(parsed).toEqual(
      bindConfig(
        keyboardBind({
          up: { modifier: 'S', key: 'KeyW' },
          skill4: { modifier: '', key: 'KeyF' },
        }),
        gamepadButtonBind({ jump: { key: 'A', trigger: 'RT' } }),
        true,
      ),
    );
  });

  it('fills only armLength when loading a v2 config', () => {
    const parsed = keyBindConfigSchema.parse(
      bindConfig(
        keyboardBind(
          {
            ability1: { modifier: 'C', key: 'Digit5' },
            sprint: { modifier: '', key: 'Digit9' },
          },
          ['armLength'],
        ),
        gamepadButtonBind({ sprint: { key: 'DLeft', trigger: 'LT' } }, ['armLength']),
      ),
    );

    expect(parsed).toEqual(
      bindConfig(
        keyboardBind({
          ability1: { modifier: 'C', key: 'Digit5' },
          sprint: { modifier: '', key: 'Digit9' },
        }),
        gamepadButtonBind({ sprint: { key: 'DLeft', trigger: 'LT' } }),
      ),
    );
  });

  it('assigns a free default when a new slot default is already used', () => {
    const parsed = keyBindConfigSchema.parse(
      bindConfig(
        keyboardBind(
          {
            skill1: { modifier: '', key: 'Digit7' },
            skill2: { modifier: '', key: 'Digit8' },
          },
          ['sprint', 'armLength'],
        ),
        gamepadButtonBind(
          {
            skill1: { key: 'DRight', trigger: '' },
            skill2: { key: 'A', trigger: 'LT' },
          },
          ['sprint', 'armLength'],
        ),
      ),
    );

    expect(parsed).toEqual(
      bindConfig(
        keyboardBind({
          skill1: { modifier: '', key: 'Digit7' },
          skill2: { modifier: '', key: 'Digit8' },
          sprint: { modifier: '', key: 'Digit1' },
          armLength: { modifier: '', key: 'Digit2' },
        }),
        gamepadButtonBind({
          skill1: { key: 'DRight', trigger: '' },
          skill2: { key: 'A', trigger: 'LT' },
          sprint: { key: 'X', trigger: '' },
          armLength: { key: 'Y', trigger: '' },
        }),
      ),
    );
  });

  it('replaces an invalid slot code and keeps the other slots', () => {
    const parsed = keyBindConfigSchema.parse(
      bindConfig(
        keyboardBind({
          skill1: { modifier: '', key: 'Enter' },
          skill2: { modifier: 'S', key: 'Digit9' },
        }),
        gamepadButtonBind({
          ability1: { key: 'Start', trigger: '' },
          ability2: { key: 'B', trigger: 'RT' },
        }),
      ),
    );

    expect(parsed).toEqual(
      bindConfig(
        keyboardBind({ skill2: { modifier: 'S', key: 'Digit9' } }),
        gamepadButtonBind({ ability2: { key: 'B', trigger: 'RT' } }),
      ),
    );
  });

  it('uses default keyboard binds when keyboard is not an object', () => {
    const parsed = keyBindConfigSchema.parse({
      keyboard: null,
      gamepad: {
        button: gamepadButtonBind({ jump: { key: 'B', trigger: 'LT' } }),
        toggle: { southPawSticks: true },
      },
    });

    expect(parsed).toEqual(
      bindConfig(keyboardBind(), gamepadButtonBind({ jump: { key: 'B', trigger: 'LT' } }), true),
    );
  });

  it('uses the default toggle when toggle is missing or invalid', () => {
    const button = gamepadButtonBind({ skill1: { key: 'Y', trigger: 'RT' } });
    const expected = bindConfig(keyboardBind(), button);

    expect(keyBindConfigSchema.parse({ keyboard: keyboardBind(), gamepad: { button } })).toEqual(
      expected,
    );
    expect(
      keyBindConfigSchema.parse({
        keyboard: keyboardBind(),
        gamepad: { button, toggle: {} },
      }),
    ).toEqual(expected);
    expect(
      keyBindConfigSchema.parse({
        keyboard: keyboardBind(),
        gamepad: { button, toggle: { southPawSticks: 'yes' } },
      }),
    ).toEqual(expected);
    expect(
      keyBindConfigSchema.parse({
        keyboard: keyboardBind(),
        gamepad: { button, toggle: { southPawSticks: true, legacy: false } },
      }),
    ).toEqual(expected);
  });

  it('uses the default config when the payload cannot be read as a config', () => {
    for (const value of [null, undefined, 'keyBindConfig', 0, [], { keyboard: keyboardBind() }]) {
      expect(keyBindConfigSchema.parse(value)).toEqual(defaultConfig);
    }

    expect(keyBindConfigSchema.safeParse(null).success).toBe(true);
  });
});
