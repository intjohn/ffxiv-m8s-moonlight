import { ControllerBase } from './controllerBase.ts';
import type { ControllerRotation } from './controllerBase.ts';
import {
  KeyboardBindCode,
  keyboardBindCodeSchema,
  type KeyboardBindSlot,
  loadKeyBindConfig,
} from './binding.ts';
import { isMacOS } from '@/utils/utils.ts';

const IS_MAC_OS = isMacOS();

const MouseButtonCode = {
  primary: 0,
  secondary: 2,
  middle: 1,
} as const;

export function getKeyboardBindCodeFromEvent(e: KeyboardEvent): KeyboardBindCode | null {
  const modifierCount = [e.altKey, e.ctrlKey, e.metaKey, e.shiftKey].filter(Boolean).length;
  if (modifierCount > 1) {
    return null;
  }
  let modifier = '';
  if (e.altKey) {
    modifier = 'M';
  } else if (e.ctrlKey) {
    modifier = 'C';
  } else if (e.metaKey) {
    modifier = 'Cmd';
  } else if (e.shiftKey) {
    modifier = 'S';
  }
  const key = e.code;
  const parsed = keyboardBindCodeSchema.safeParse({ modifier, key });
  return parsed.success ? parsed.data : null;
}

function getKeyboardBindCodeString(bindCode: KeyboardBindCode): string {
  return `${bindCode.modifier}+${bindCode.key}`;
}

export class KeyboardMouseController extends ControllerBase {
  private keyHandlerMap = new Map<string, [() => void, () => void]>();
  private armedHandlerMap = new Map<string, () => void>();
  /** Base key code → skill handler armed on keydown (for reliable keyup). */
  private mouseHandlerMap = new Map<number, [() => void, () => void]>();
  private armedMouseHandlerMap = new Map<number, () => void>();
  private slotHandlerMap: Record<KeyboardBindSlot, [() => void, () => void]>;
  private canvas: HTMLCanvasElement;
  private btnMainRotatePressed = false;
  private btnSubRotatePressed = false;
  private keyDownHandler: ((e: KeyboardEvent) => void) | null = null;
  private keyUpHandler: ((e: KeyboardEvent) => void) | null = null;
  private mouseDownHandler: ((e: MouseEvent) => void) | null = null;
  private mouseUpHandler: ((e: MouseEvent) => void) | null = null;
  private mouseMoveHandler: ((e: MouseEvent) => void) | null = null;
  private wheelHandler: ((e: WheelEvent) => void) | null = null;
  private contextmenuHandler: ((e: PointerEvent) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    super();
    this.canvas = canvas;

    this.slotHandlerMap = {
      up: [this._onBtnUpPressed, this._onBtnUpReleased],
      down: [this._onBtnDownPressed, this._onBtnDownReleased],
      left: [this._onBtnLeftPressed, this._onBtnLeftReleased],
      right: [this._onBtnRightPressed, this._onBtnRightReleased],
      upLeft: [this._onBtnUpLeftPressed, this._onBtnUpLeftReleased],
      upRight: [this._onBtnUpRightPressed, this._onBtnUpRightReleased],
      skill1: [this._onBtnSkill1Pressed, this._onBtnSkill1Released],
      skill2: [this._onBtnSkill2Pressed, this._onBtnSkill2Released],
      skill3: [this._onBtnSkill3Pressed, this._onBtnSkill3Released],
      skill4: [this._onBtnSkill4Pressed, this._onBtnSkill4Released],
      ability1: [this._onBtnAbility1Pressed, this._onBtnAbility1Released],
      ability2: [this._onBtnAbility2Pressed, this._onBtnAbility2Released],
      jump: [this._onBtnJumpPressed, this._onBtnJumpReleased],
      sprint: [this._onBtnSprintPressed, this._onBtnSprintReleased],
      armLength: [this._onBtnArmLengthPressed, this._onBtnArmLengthReleased],
    };

    this.configure();
  }

  private registerEventListeners() {
    // Register key down handler.
    if (this.keyDownHandler) {
      document.removeEventListener('keydown', this.keyDownHandler);
    }
    this.keyDownHandler = (e: KeyboardEvent) => {
      if (e.repeat) return;

      const bindCode = getKeyboardBindCodeFromEvent(e);
      if (bindCode) {
        e.preventDefault();
        e.stopPropagation();
        const bindCodeString = getKeyboardBindCodeString(bindCode);
        const handler = this.keyHandlerMap.get(bindCodeString);
        if (handler) {
          handler[0]();
          this.armedHandlerMap.set(bindCodeString, handler[1]);
        }
      }
    };
    document.addEventListener('keydown', this.keyDownHandler);

    // Register key up handler.
    if (this.keyUpHandler) {
      document.removeEventListener('keyup', this.keyUpHandler);
    }
    this.keyUpHandler = (e: KeyboardEvent) => {
      const bindCode = getKeyboardBindCodeFromEvent(e);
      if (bindCode) {
        const bindCodeString = getKeyboardBindCodeString(bindCode);
        const handler = this.armedHandlerMap.get(bindCodeString);
        if (handler) {
          handler();
          this.armedHandlerMap.delete(bindCodeString);
        }
      }
    };
    document.addEventListener('keyup', this.keyUpHandler);

    // Register mouse down handler.
    if (this.mouseDownHandler) {
      this.canvas.removeEventListener('mousedown', this.mouseDownHandler);
    }
    this.mouseDownHandler = (e: MouseEvent) => {
      const handler = this.mouseHandlerMap.get(e.button);
      if (handler) {
        handler[0]();
        this.armedMouseHandlerMap.set(e.button, handler[1]);
      }
      if ((e.button === 0 || e.button === 2) && !document.pointerLockElement) {
        this.canvas.requestPointerLock();
      }
    };
    this.canvas.addEventListener('mousedown', this.mouseDownHandler);

    // Register mouse up handler.
    if (this.mouseUpHandler) {
      this.canvas.removeEventListener('mouseup', this.mouseUpHandler);
    }
    this.mouseUpHandler = (e: MouseEvent) => {
      const handler = this.armedMouseHandlerMap.get(e.button);
      if (handler) {
        handler();
        this.armedMouseHandlerMap.delete(e.button);
        if (
          !this.btnMainRotatePressed &&
          !this.btnSubRotatePressed &&
          document.pointerLockElement === this.canvas
        ) {
          document.exitPointerLock();
        }
      }
    };
    this.canvas.addEventListener('mouseup', this.mouseUpHandler);

    // Register mouse move handler.
    if (this.mouseMoveHandler) {
      this.canvas.removeEventListener('mousemove', this.mouseMoveHandler);
    }
    this.mouseMoveHandler = (e: MouseEvent) => {
      const rotation: ControllerRotation = { x: e.movementX, y: e.movementY };
      this.onMainRotation(rotation);
      this.onSubRotation(rotation);
    };
    this.canvas.addEventListener('mousemove', this.mouseMoveHandler);

    // Register wheel handler.
    if (this.wheelHandler) {
      this.canvas.removeEventListener('wheel', this.wheelHandler);
    }
    this.wheelHandler = (e: WheelEvent) => {
      e.preventDefault();
      const normalized = Math.sign(e.deltaY);
      this._onZoom(IS_MAC_OS ? -normalized : normalized);
    };
    this.canvas.addEventListener('wheel', this.wheelHandler);

    // Register contextmenu handler.
    if (this.contextmenuHandler) {
      this.canvas.removeEventListener('contextmenu', this.contextmenuHandler);
    }
    this.contextmenuHandler = (e: PointerEvent) => e.preventDefault();
    this.canvas.addEventListener('contextmenu', this.contextmenuHandler);
  }

  configure() {
    this.keyHandlerMap.clear();
    const { keyboard: keyboardBinds } = loadKeyBindConfig();

    // Map bind codes to handlers.
    Object.keys(this.slotHandlerMap).forEach(slot => {
      const bindCodeString = getKeyboardBindCodeString(
        keyboardBinds.getBindCode(slot as KeyboardBindSlot),
      );
      this.keyHandlerMap.set(bindCodeString, this.slotHandlerMap[slot as KeyboardBindSlot]);
    });

    // Map mouse buttons to handlers.
    this.mouseHandlerMap.set(MouseButtonCode.primary, [
      () => this.handleMousePrimaryBtnDown(),
      () => this.handleMousePrimaryBtnUp(),
    ]);
    this.mouseHandlerMap.set(MouseButtonCode.secondary, [
      () => this.handleMouseSecondaryBtnDown(),
      () => this.handleMouseSecondaryBtnUp(),
    ]);
    this.mouseHandlerMap.set(MouseButtonCode.middle, [
      this._onBtnAutoMovePressed,
      this._onBtnAutoMoveReleased,
    ]);

    // Register keyboard/mouse event listeners.
    this.registerEventListeners();
  }

  private handleMousePrimaryBtnDown() {
    this.btnMainRotatePressed = true;
    this._onBtnMainRotatePressed();
  }

  private handleMousePrimaryBtnUp() {
    this.btnMainRotatePressed = false;
    this._onBtnMainRotateReleased();
  }

  private handleMouseSecondaryBtnDown() {
    this.btnSubRotatePressed = true;
    this._onBtnSubRotatePressed();
  }

  private handleMouseSecondaryBtnUp() {
    this.btnSubRotatePressed = false;
    this._onBtnSubRotateReleased();
  }

  private onMainRotation(rotation: ControllerRotation) {
    if (this.btnMainRotatePressed) this._onMainRotation(rotation);
  }

  private onSubRotation(rotation: ControllerRotation) {
    if (this.btnSubRotatePressed) this._onSubRotation(rotation);
  }

  dispose() {
    if (this.keyDownHandler) {
      document.removeEventListener('keydown', this.keyDownHandler);
      this.keyDownHandler = null;
    }
    if (this.keyUpHandler) {
      document.removeEventListener('keyup', this.keyUpHandler);
      this.keyUpHandler = null;
    }
    if (this.mouseDownHandler) {
      this.canvas.removeEventListener('mousedown', this.mouseDownHandler);
      this.mouseDownHandler = null;
    }
    if (this.mouseUpHandler) {
      this.canvas.removeEventListener('mouseup', this.mouseUpHandler);
      this.mouseUpHandler = null;
    }
    if (this.mouseMoveHandler) {
      this.canvas.removeEventListener('mousemove', this.mouseMoveHandler);
      this.mouseMoveHandler = null;
    }
    if (this.wheelHandler) {
      this.canvas.removeEventListener('wheel', this.wheelHandler);
      this.wheelHandler = null;
    }
    if (this.contextmenuHandler) {
      this.canvas.removeEventListener('contextmenu', this.contextmenuHandler);
      this.contextmenuHandler = null;
    }
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock();
    }
  }
}
