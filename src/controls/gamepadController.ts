import { ControllerBase } from './controllerBase.ts';
import {
  GAMEPAD_BIND_CODE_BUTTON_ID_MAP,
  loadKeyBindConfig,
  type GamepadButtonBindSlot,
  type GamepadButtonBindCode,
  type GamepadButtonBindWrapper,
  type GamepadToggleBindWrapper,
} from './binding.ts';

const STICK_DEADZONE = 0.2;
const RS_ROTATE_SCALE = 25;
const ZOOM_INTERVAL_MS = 120;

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

export function buttonPressed(pad: Gamepad, code: GamepadButtonBindCode): boolean {
  const btn = pad.buttons[GAMEPAD_BIND_CODE_BUTTON_ID_MAP[code]];
  if (!btn) return false;
  return btn.pressed || btn.value > 0.5;
}

type GamepadButtonHandlers = { press: () => void; release: () => void };

type stickControl = 'moveStick' | 'camStick';
const leftStickAxesIds = {
  x: 0,
  y: 1,
} as const;
const rightStickAxesIds = {
  x: 2,
  y: 3,
} as const;
type stickAxesIds = typeof leftStickAxesIds | typeof rightStickAxesIds;

/**
 * Polls the Gamepad API and maps sticks/buttons onto ControllerBase events.
 * Call update() once per animation frame while active.
 */
export class GamepadController extends ControllerBase {
  private bindCodeHandlerMap = new Map<GamepadButtonBindCode, GamepadButtonHandlers>();
  private prevButtons = new Map<GamepadButtonBindCode, boolean>();
  private moveStick: GamepadMoveStick | null = null;
  private mainRotateActive = false;
  private lastZoomAt = 0;
  private padIndex: number | null = null;
  private gamepadButtonBinds: GamepadButtonBindWrapper;
  private gamepadToggleBinds: GamepadToggleBindWrapper;
  private slotHandlerMap: Record<GamepadButtonBindSlot, GamepadButtonHandlers>;
  private stickAxesMap: Record<stickControl, stickAxesIds>;
  private zoomTriggerPressed = false;
  private gamepadConnectedHandler: (e: GamepadEvent) => void;
  private gamepadDisconnectedHandler: (e: GamepadEvent) => void;

  constructor() {
    super();

    // Get slot to bind code map
    const { gamepad } = loadKeyBindConfig();
    this.gamepadButtonBinds = gamepad.button;
    this.gamepadToggleBinds = gamepad.toggle;

    // Get slot to handler map
    this.slotHandlerMap = {
      skill1: { press: () => this._onBtnSkill1Pressed(), release: () => this._onBtnSkill1Released() },
      skill2: { press: () => this._onBtnSkill2Pressed(), release: () => this._onBtnSkill2Released() },
      skill3: { press: () => this._onBtnSkill3Pressed(), release: () => this._onBtnSkill3Released() },
      skill4: { press: () => this._onBtnSkill4Pressed(), release: () => this._onBtnSkill4Released() },
      ability1: { press: () => this._onBtnAbility1Pressed(), release: () => this._onBtnAbility1Released() },
      ability2: { press: () => this._onBtnAbility2Pressed(), release: () => this._onBtnAbility2Released() },
      jump: { press: () => this._onBtnJumpPressed(), release: () => this._onBtnJumpReleased() },
      zoomTrigger: { press: () => this.handleZoomTriggerPressed(), release: () => this.handleZoomTriggerReleased() },
    };

    // Build bind code to handler map
    for (const slot of (Object.keys(this.slotHandlerMap) as GamepadButtonBindSlot[])) {
      this.bindCodeHandlerMap.set(this.gamepadButtonBinds.getBindCode(slot), this.slotHandlerMap[slot]);
    }

    // Build stick axes map
    this.stickAxesMap = {
      moveStick: this.gamepadToggleBinds.getBindCode('southPawSticks') ? rightStickAxesIds : leftStickAxesIds,
      camStick: this.gamepadToggleBinds.getBindCode('southPawSticks') ? leftStickAxesIds : rightStickAxesIds,
    };

    // Register gamepad connected and disconnected handlers
    this.gamepadConnectedHandler = (e: GamepadEvent) => {
      if (this.padIndex === null) this.padIndex = e.gamepad.index;
    };
    this.gamepadDisconnectedHandler = (e: GamepadEvent) => {
      if (this.padIndex === e.gamepad.index) {
        this.releaseAll();
        this.padIndex = null;
      }
    };
    window.addEventListener('gamepadconnected', this.gamepadConnectedHandler);
    window.addEventListener('gamepaddisconnected', this.gamepadDisconnectedHandler);
  }

  /** Camera-relative move stick after deadzone, or null when idle. */
  getMoveStick(): GamepadMoveStick | null {
    return this.moveStick;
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

    const moveX = pad.axes[this.stickAxesMap.moveStick.x] ?? 0;
    const moveY = pad.axes[this.stickAxesMap.moveStick.y] ?? 0;
    const camX = pad.axes[this.stickAxesMap.camStick.x] ?? 0;
    const camY = pad.axes[this.stickAxesMap.camStick.y] ?? 0;

    this.moveStick = applyDeadzone(moveX, moveY);

    for (const bindCode of (Object.keys(this.bindCodeHandlerMap) as GamepadButtonBindCode[])) {
      const pressed = buttonPressed(pad, bindCode);
      const wasPressed = this.prevButtons.get(bindCode) ?? false;
      if (pressed === wasPressed) continue;
      this.prevButtons.set(bindCode, pressed);
      const handler = this.bindCodeHandlerMap.get(bindCode);
      if (!handler) continue;
      if (pressed) handler.press();
      else handler.release();
    }

    const rs = applyDeadzone(camX, camY);

    if (this.zoomTriggerPressed) {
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
      this.bindCodeHandlerMap.get(index)?.release();
    }
    this.zoomTriggerPressed = false;
  }

  dispose() {
    window.removeEventListener('gamepadconnected', this.gamepadConnectedHandler);
    window.removeEventListener('gamepaddisconnected', this.gamepadDisconnectedHandler);
    this.releaseAll();
  }

  private handleZoomTriggerPressed() {
    this.zoomTriggerPressed = true;
  }

  private handleZoomTriggerReleased() {
    this.zoomTriggerPressed = false;
  }
}
