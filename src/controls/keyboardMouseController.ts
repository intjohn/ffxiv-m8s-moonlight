import { ControllerBase } from './controllerBase.ts';
import type { ControllerRotation } from './controllerBase.ts';

export type MovementKeyCode =
  | 'Space' | 'KeyQ' | 'KeyW' | 'KeyE' | 'KeyA' | 'KeyS' | 'KeyD'
  | 'Digit1' | 'Digit2' | 'Digit3' | 'Digit4';

/** Any KeyboardEvent.code string usable for skill binds. */
export type SkillKeyCode = string;

export type SkillSlot = 'skill1' | 'skill2' | 'skill3' | 'skill4';

export interface SkillKeyBinds {
  skill1: SkillKeyCode;
  skill2: SkillKeyCode;
  skill3: SkillKeyCode;
  skill4: SkillKeyCode;
}

export interface KeyboardMouseConfig {
  keys?: {
    up?: MovementKeyCode;
    down?: MovementKeyCode;
    left?: MovementKeyCode;
    right?: MovementKeyCode;
    upLeft?: MovementKeyCode;
    upRight?: MovementKeyCode;
    skill1?: SkillKeyCode;
    skill2?: SkillKeyCode;
    skill3?: SkillKeyCode;
    skill4?: SkillKeyCode;
  };
  mouseButtonSwitch?: boolean;
}

type ConfigKeysKey = keyof NonNullable<KeyboardMouseConfig['keys']>;

const MOVEMENT_RESERVED: ReadonlySet<string> = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE',
]);

const DEFAULT_SKILL_BINDS: SkillKeyBinds = {
  skill1: 'Digit1',
  skill2: 'Digit2',
  skill3: 'Digit3',
  skill4: 'Digit4',
};

const DEFAULT_CONFIG: KeyboardMouseConfig = {
  keys: {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    upLeft: 'KeyQ',
    upRight: 'KeyE',
    ...DEFAULT_SKILL_BINDS,
  },
  mouseButtonSwitch: false,
};

const SKILL_STORAGE_KEY = 'skillKeys';

export function keyCodeToLabel(code: string): string {
  if (code === 'Space') return 'Space';
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Numpad')) return `N${code.slice(6)}`;
  return code;
}

export function isReservedMovementKey(code: string): boolean {
  return MOVEMENT_RESERVED.has(code);
}

export function isBindableSkillKey(code: string): boolean {
  if (!code || code === 'Escape' || code === 'Tab' || code === 'MetaLeft' || code === 'MetaRight') {
    return false;
  }
  if (isReservedMovementKey(code)) return false;
  return true;
}

export function loadSkillKeys(): SkillKeyBinds {
  const stored = localStorage.getItem(SKILL_STORAGE_KEY);
  if (!stored) return { ...DEFAULT_SKILL_BINDS };
  try {
    const parsed = JSON.parse(stored) as Partial<SkillKeyBinds>;
    const binds: SkillKeyBinds = { ...DEFAULT_SKILL_BINDS };
    for (const slot of ['skill1', 'skill2', 'skill3', 'skill4'] as SkillSlot[]) {
      const code = parsed[slot];
      if (typeof code === 'string' && isBindableSkillKey(code)) {
        binds[slot] = code;
      }
    }
    // Resolve duplicate skill binds by resetting later slots to defaults
    const used = new Set<string>();
    for (const slot of ['skill1', 'skill2', 'skill3', 'skill4'] as SkillSlot[]) {
      if (used.has(binds[slot])) {
        binds[slot] = DEFAULT_SKILL_BINDS[slot];
      }
      used.add(binds[slot]);
    }
    return binds;
  } catch {
    return { ...DEFAULT_SKILL_BINDS };
  }
}

export function saveSkillKeys(binds: SkillKeyBinds) {
  localStorage.setItem(SKILL_STORAGE_KEY, JSON.stringify(binds));
}

export class KeyboardMouseController extends ControllerBase {
  private keyMapping = new Map<string, [() => void, () => void]>();
  private mouseBtnMapping = new Map<number, [() => void, () => void]>();
  private configKeysKeyMapping: Record<ConfigKeysKey, [() => void, () => void]>;
  private config: KeyboardMouseConfig = {};
  private canvas: HTMLCanvasElement;
  private btnMainRotatePressed = false;
  private btnSubRotatePressed = false;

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
      skill1: [this._onBtnSkill1Pressed, this._onBtnSkill1Released],
      skill2: [this._onBtnSkill2Pressed, this._onBtnSkill2Released],
      skill3: [this._onBtnSkill3Pressed, this._onBtnSkill3Released],
      skill4: [this._onBtnSkill4Pressed, this._onBtnSkill4Released],
    };

    const skillKeys = loadSkillKeys();
    this.configure({
      keys: { ...DEFAULT_CONFIG.keys, ...skillKeys },
      mouseButtonSwitch: false,
    });
    this.registerEventListeners();
  }

  configureSkillKeys(binds: SkillKeyBinds) {
    saveSkillKeys(binds);
    this.configure({
      keys: { ...this.config.keys, ...binds },
      mouseButtonSwitch: this.config.mouseButtonSwitch,
    });
  }

  getSkillKeys(): SkillKeyBinds {
    return {
      skill1: this.config.keys?.skill1 ?? DEFAULT_SKILL_BINDS.skill1,
      skill2: this.config.keys?.skill2 ?? DEFAULT_SKILL_BINDS.skill2,
      skill3: this.config.keys?.skill3 ?? DEFAULT_SKILL_BINDS.skill3,
      skill4: this.config.keys?.skill4 ?? DEFAULT_SKILL_BINDS.skill4,
    };
  }

  private registerEventListeners() {
    document.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.repeat) return;
      const handler = this.keyMapping.get(e.code);
      if (handler) {
        e.preventDefault();
        handler[0]();
      }
    });

    document.addEventListener('keyup', (e: KeyboardEvent) => {
      const handler = this.keyMapping.get(e.code);
      if (handler) handler[1]();
    });

    this.canvas.addEventListener('mousedown', (e: MouseEvent) => {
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

    const nextKeys = { ...this.config.keys, ...keys };
    if (keys) {
      this.keyMapping.clear();
      for (const [key, value] of Object.entries(nextKeys)) {
        if (!value) continue;
        const k = key as ConfigKeysKey;
        this.keyMapping.set(value, this.configKeysKeyMapping[k]);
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

    this.config = { keys: nextKeys, mouseButtonSwitch };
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
