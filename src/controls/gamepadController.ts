import { ControllerBase } from './controllerBase.ts';

/** Standard Gamepad button index (Xbox-style layout). */
export type GamepadButtonIndex = number;

export type GamepadActionSlot =
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'skill4'
  | 'ability1'
  | 'ability2'
  | 'jump';

export interface GamepadActionBinds {
  skill1: GamepadButtonIndex;
  skill2: GamepadButtonIndex;
  skill3: GamepadButtonIndex;
  skill4: GamepadButtonIndex;
  ability1: GamepadButtonIndex;
  ability2: GamepadButtonIndex;
  jump: GamepadButtonIndex;
}

export const GAMEPAD_ACTION_SLOTS: GamepadActionSlot[] = [
  'skill1',
  'skill2',
  'skill3',
  'skill4',
  'ability1',
  'ability2',
  'jump',
];

/** Face + d-pad + RB. LB (4) is reserved for zoom. */
export const BINDABLE_GAMEPAD_BUTTONS: readonly number[] = [
  0, 1, 2, 3, // A B X Y
  5, // RB
  12, 13, 14, 15, // D-pad
];

const LB_BUTTON = 4;
const STICK_DEADZONE = 0.2;
const RS_ROTATE_SCALE = 25;
const ZOOM_INTERVAL_MS = 120;
const STORAGE_KEY = 'gamepadActionBinds';

const DEFAULT_ACTION_BINDS: GamepadActionBinds = {
  skill1: 2, // X
  skill2: 3, // Y
  skill3: 1, // B
  skill4: 12, // D-pad Up
  ability1: 5, // RB
  ability2: 14, // D-pad Left
  jump: 0, // A
};

const BUTTON_LABELS: Record<number, string> = {
  0: 'A',
  1: 'B',
  2: 'X',
  3: 'Y',
  4: 'LB',
  5: 'RB',
  12: 'D↑',
  13: 'D↓',
  14: 'D←',
  15: 'D→',
};

export function gamepadButtonLabel(index: GamepadButtonIndex): string {
  return BUTTON_LABELS[index] ?? `Btn${index}`;
}

export function isBindableGamepadButton(index: number): boolean {
  return BINDABLE_GAMEPAD_BUTTONS.includes(index);
}

function dedupeActionBinds(binds: GamepadActionBinds): GamepadActionBinds {
  const used = new Set<number>();
  const next = { ...binds };
  for (const slot of GAMEPAD_ACTION_SLOTS) {
    if (used.has(next[slot]) || !isBindableGamepadButton(next[slot])) {
      next[slot] = DEFAULT_ACTION_BINDS[slot];
    }
    used.add(next[slot]);
  }
  return next;
}

export function loadGamepadActionBinds(): GamepadActionBinds {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return { ...DEFAULT_ACTION_BINDS };
  try {
    const parsed = JSON.parse(stored) as Partial<GamepadActionBinds>;
    const binds: GamepadActionBinds = { ...DEFAULT_ACTION_BINDS };
    for (const slot of GAMEPAD_ACTION_SLOTS) {
      const value = parsed[slot];
      if (typeof value === 'number' && isBindableGamepadButton(value)) {
        binds[slot] = value;
      }
    }
    return dedupeActionBinds(binds);
  } catch {
    return { ...DEFAULT_ACTION_BINDS };
  }
}

export function saveGamepadActionBinds(binds: GamepadActionBinds) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(binds));
}

export interface GamepadMoveStick {
  x: number;
  y: number;
}

function applyDeadzone(x: number, y: number): { x: number; y: number } | null {
  const mag = Math.hypot(x, y);
  if (mag < STICK_DEADZONE) return null;
  const scale = Math.min(1, (mag - STICK_DEADZONE) / (1 - STICK_DEADZONE)) / mag;
  return { x: x * scale, y: y * scale };
}

function buttonPressed(pad: Gamepad, index: number): boolean {
  const btn = pad.buttons[index];
  if (!btn) return false;
  return btn.pressed || btn.value > 0.5;
}

type ActionHandler = { press: () => void; release: () => void };

/**
 * Polls the Gamepad API and maps sticks/buttons onto ControllerBase events.
 * Call update() once per animation frame while active.
 */
export class GamepadController extends ControllerBase {
  private actionBinds: GamepadActionBinds;
  private actionMapping = new Map<number, ActionHandler>();
  private prevButtons = new Map<number, boolean>();
  private moveStick: GamepadMoveStick | null = null;
  private mainRotateActive = false;
  private lastZoomAt = 0;
  private padIndex: number | null = null;

  constructor(binds: GamepadActionBinds = loadGamepadActionBinds()) {
    super();
    this.actionBinds = { ...binds };
    this.rebuildActionMapping();
    window.addEventListener('gamepadconnected', this.onConnected);
    window.addEventListener('gamepaddisconnected', this.onDisconnected);
  }

  private onConnected = (e: GamepadEvent) => {
    if (this.padIndex === null) this.padIndex = e.gamepad.index;
  };

  private onDisconnected = (e: GamepadEvent) => {
    if (this.padIndex === e.gamepad.index) {
      this.releaseAll();
      this.padIndex = null;
    }
  };

  configureActionBinds(binds: GamepadActionBinds) {
    this.actionBinds = { ...binds };
    this.rebuildActionMapping();
  }

  getActionBinds(): GamepadActionBinds {
    return { ...this.actionBinds };
  }

  /** Camera-relative move stick after deadzone, or null when idle. */
  getMoveStick(): GamepadMoveStick | null {
    return this.moveStick;
  }

  private rebuildActionMapping() {
    this.actionMapping.clear();
    const handlers: Record<GamepadActionSlot, ActionHandler> = {
      skill1: { press: () => this._onBtnSkill1Pressed(), release: () => this._onBtnSkill1Released() },
      skill2: { press: () => this._onBtnSkill2Pressed(), release: () => this._onBtnSkill2Released() },
      skill3: { press: () => this._onBtnSkill3Pressed(), release: () => this._onBtnSkill3Released() },
      skill4: { press: () => this._onBtnSkill4Pressed(), release: () => this._onBtnSkill4Released() },
      ability1: { press: () => this._onBtnAbility1Pressed(), release: () => this._onBtnAbility1Released() },
      ability2: { press: () => this._onBtnAbility2Pressed(), release: () => this._onBtnAbility2Released() },
      jump: { press: () => this._onBtnJumpPressed(), release: () => this._onBtnJumpReleased() },
    };
    for (const slot of GAMEPAD_ACTION_SLOTS) {
      this.actionMapping.set(this.actionBinds[slot], handlers[slot]);
    }
  }

  private resolvePad(): Gamepad | null {
    const pads = navigator.getGamepads();
    if (this.padIndex !== null) {
      const pad = pads[this.padIndex];
      if (pad) return pad;
    }
    for (const pad of pads) {
      if (pad) {
        this.padIndex = pad.index;
        return pad;
      }
    }
    return null;
  }

  update(ts: DOMHighResTimeStamp) {
    const pad = this.resolvePad();
    if (!pad) {
      this.releaseAll();
      return;
    }

    const lx = pad.axes[0] ?? 0;
    const ly = pad.axes[1] ?? 0;
    const rx = pad.axes[2] ?? 0;
    const ry = pad.axes[3] ?? 0;

    this.moveStick = applyDeadzone(lx, ly);

    const lbHeld = buttonPressed(pad, LB_BUTTON);
    const rs = applyDeadzone(rx, ry);

    if (lbHeld) {
      this.setMainRotate(false);
      if (rs && Math.abs(rs.y) > Math.abs(rs.x) * 0.5) {
        const now = ts;
        if (now - this.lastZoomAt >= ZOOM_INTERVAL_MS) {
          this.lastZoomAt = now;
          // Positive wheel deltaY zooms out in the existing handler.
          this._onZoom(rs.y > 0 ? 100 : -100);
        }
      }
    } else if (rs) {
      this.setMainRotate(true);
      this._onMainRotation({
        x: rs.x * RS_ROTATE_SCALE,
        y: rs.y * RS_ROTATE_SCALE,
      });
    } else {
      this.setMainRotate(false);
    }

    const watched = new Set<number>([
      ...BINDABLE_GAMEPAD_BUTTONS,
      ...GAMEPAD_ACTION_SLOTS.map((s) => this.actionBinds[s]),
    ]);

    for (const index of watched) {
      const pressed = buttonPressed(pad, index);
      const wasPressed = this.prevButtons.get(index) ?? false;
      if (pressed === wasPressed) continue;
      this.prevButtons.set(index, pressed);
      const handler = this.actionMapping.get(index);
      if (!handler) continue;
      if (pressed) handler.press();
      else handler.release();
    }
  }

  private setMainRotate(active: boolean) {
    if (active === this.mainRotateActive) return;
    this.mainRotateActive = active;
    if (active) this._onBtnMainRotatePressed();
    else this._onBtnMainRotateReleased();
  }

  private releaseAll() {
    this.moveStick = null;
    this.setMainRotate(false);
    for (const [index, wasPressed] of this.prevButtons) {
      if (!wasPressed) continue;
      this.prevButtons.set(index, false);
      this.actionMapping.get(index)?.release();
    }
  }

  dispose() {
    window.removeEventListener('gamepadconnected', this.onConnected);
    window.removeEventListener('gamepaddisconnected', this.onDisconnected);
    this.releaseAll();
  }
}

/** Poll once for any newly pressed bindable button (settings rebind). */
export function pollGamepadBindPress(
  prev: Map<number, boolean>
): GamepadButtonIndex | null {
  const pads = navigator.getGamepads();
  for (const pad of pads) {
    if (!pad) continue;
    for (const index of BINDABLE_GAMEPAD_BUTTONS) {
      const pressed = buttonPressed(pad, index);
      const was = prev.get(index) ?? false;
      prev.set(index, pressed);
      if (pressed && !was) return index;
    }
  }
  return null;
}
