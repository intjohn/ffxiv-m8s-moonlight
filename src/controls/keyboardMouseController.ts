import { ControllerBase } from './controllerBase.ts';
import type { ControllerRotation } from './controllerBase.ts';

export type KeyboardMouseKeyCode =
  | 'Space' | 'KeyQ' | 'KeyW' | 'KeyE' | 'KeyA' | 'KeyS' | 'KeyD'
  | 'Digit1' | 'Digit2' | 'Digit3' | 'Digit4';

export type RhythmKeyOption = 'Space' | 'Digit1' | 'Mouse0';

export interface KeyboardMouseConfig {
  keys?: {
    up?: KeyboardMouseKeyCode;
    down?: KeyboardMouseKeyCode;
    left?: KeyboardMouseKeyCode;
    right?: KeyboardMouseKeyCode;
    upLeft?: KeyboardMouseKeyCode;
    upRight?: KeyboardMouseKeyCode;
    attack?: KeyboardMouseKeyCode;
  };
  mouseButtonSwitch?: boolean;
}

type ConfigKeysKey = keyof NonNullable<KeyboardMouseConfig['keys']>;

const DEFAULT_CONFIG: KeyboardMouseConfig = {
  keys: {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    upLeft: 'KeyQ',
    upRight: 'KeyE',
    attack: 'Space',
  },
  mouseButtonSwitch: false,
};

export function rhythmKeyToCode(key: RhythmKeyOption): KeyboardMouseKeyCode | null {
  if (key === 'Space') return 'Space';
  if (key === 'Digit1') return 'Digit1';
  return null;
}

export function loadRhythmKey(): RhythmKeyOption {
  const stored = localStorage.getItem('rhythmKey');
  if (stored === 'Digit1' || stored === 'Mouse0') return stored;
  return 'Space';
}

export function saveRhythmKey(key: RhythmKeyOption) {
  localStorage.setItem('rhythmKey', key);
}

export class KeyboardMouseController extends ControllerBase {
  private keyMapping = new Map<KeyboardMouseKeyCode, [() => void, () => void]>();
  private mouseBtnMapping = new Map<number, [() => void, () => void]>();
  private configKeysKeyMapping: Record<ConfigKeysKey, [() => void, () => void]>;
  private config: KeyboardMouseConfig = {};
  private canvas: HTMLCanvasElement;
  private btnMainRotatePressed = false;
  private btnSubRotatePressed = false;
  private rhythmMouseEnabled = false;
  private onRhythmMouseClick: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    super();
    this.canvas = canvas;

    this.configKeysKeyMapping = {
      up: [this._onBtnUpPressed, this._onBtnUpReleased],
      down: [this._onBtnDownPressed, this._onBtnDownReleased],
      left: [this._onBtnLeftPressed, this._onBtnLeftReleased],
      right: [this._onBtnRightPressed, this._onBtnRightReleased],
      upLeft: [this._onBtnUpLeftPressed, this._onBtnUpLeftReleased],
      upRight: [this._onBtnUpRightPressed, this._onBtnUpRightReleased],
      attack: [this._onBtnAttackPressed, this._onBtnAttackReleased],
    };

    this.configure(DEFAULT_CONFIG);
    this.registerEventListeners();
  }

  setRhythmMouseEnabled(enabled: boolean, onClick?: () => void) {
    this.rhythmMouseEnabled = enabled;
    this.onRhythmMouseClick = onClick ?? null;
  }

  configureRhythmKey(key: RhythmKeyOption) {
    const code = rhythmKeyToCode(key);
    if (code) {
      this.configure({ keys: { ...this.config.keys, attack: code } });
    }
    saveRhythmKey(key);
  }

  private registerEventListeners() {
    document.addEventListener('keydown', (e: KeyboardEvent) => {
      const handler = this.keyMapping.get(e.code as KeyboardMouseKeyCode);
      if (handler) {
        e.preventDefault();
        handler[0]();
      }
    });

    document.addEventListener('keyup', (e: KeyboardEvent) => {
      const handler = this.keyMapping.get(e.code as KeyboardMouseKeyCode);
      if (handler) handler[1]();
    });

    this.canvas.addEventListener('mousedown', (e: MouseEvent) => {
      if (this.rhythmMouseEnabled && e.button === 0 && loadRhythmKey() === 'Mouse0') {
        this.onRhythmMouseClick?.();
        return;
      }
      const handler = this.mouseBtnMapping.get(e.button);
      if (handler) handler[0]();
      if ((e.button === 0 || e.button === 2) && !document.pointerLockElement) {
        this.canvas.requestPointerLock();
      }
    });

    this.canvas.addEventListener('mouseup', (e: MouseEvent) => {
      const handler = this.mouseBtnMapping.get(e.button);
      if (handler) handler[1]();
      if (!this.btnMainRotatePressed && !this.btnSubRotatePressed && document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
    });

    this.canvas.addEventListener('mousemove', (e: MouseEvent) => {
      const rotation: ControllerRotation = { x: e.movementX, y: e.movementY };
      this.onMainRotation(rotation);
      this.onSubRotation(rotation);
    });

    this.canvas.addEventListener(
      'wheel',
      (e: WheelEvent) => {
        e.preventDefault();
        this._onZoom(e.deltaY);
      },
      { passive: false }
    );

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  configure({ keys, mouseButtonSwitch }: KeyboardMouseConfig) {
    const onMainPress = this.onBtnMainRotatePressed.bind(this);
    const onMainRelease = this.onBtnMainRotateReleased.bind(this);
    const onSubPress = this.onBtnSubRotatePressed.bind(this);
    const onSubRelease = this.onBtnSubRotateReleased.bind(this);

    if (keys) {
      for (const [key, value] of Object.entries(keys)) {
        const k = key as ConfigKeysKey;
        if (this.config.keys?.[k] && this.config.keys[k] !== value) {
          this.keyMapping.delete(this.config.keys[k] as KeyboardMouseKeyCode);
        }
        this.keyMapping.set(value as KeyboardMouseKeyCode, this.configKeysKeyMapping[k]);
      }
    }

    if (mouseButtonSwitch) {
      this.mouseBtnMapping.set(0, [onSubPress, onSubRelease]);
      this.mouseBtnMapping.set(2, [onMainPress, onMainRelease]);
    } else {
      this.mouseBtnMapping.set(0, [onMainPress, onMainRelease]);
      this.mouseBtnMapping.set(2, [onSubPress, onSubRelease]);
    }

    this.mouseBtnMapping.set(1, [this._onBtnAutoMovePressed, this._onBtnAutoMoveReleased]);

    this.config = { keys: { ...keys }, mouseButtonSwitch };
  }

  private onBtnMainRotatePressed() {
    this.btnMainRotatePressed = true;
    this._onBtnMainRotatePressed();
  }

  private onBtnMainRotateReleased() {
    this.btnMainRotatePressed = false;
    this._onBtnMainRotateReleased();
  }

  private onBtnSubRotatePressed() {
    this.btnSubRotatePressed = true;
    this._onBtnSubRotatePressed();
  }

  private onBtnSubRotateReleased() {
    this.btnSubRotatePressed = false;
    this._onBtnSubRotateReleased();
  }

  private onMainRotation(rotation: ControllerRotation) {
    if (this.btnMainRotatePressed) this._onMainRotation(rotation);
  }

  private onSubRotation(rotation: ControllerRotation) {
    if (this.btnSubRotatePressed) this._onSubRotation(rotation);
  }
}
