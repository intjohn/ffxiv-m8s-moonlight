import { ControllerBase } from './controllerBase.ts';
import type { ControllerRotation } from './controllerBase.ts';

/** Any KeyboardEvent.code string usable for key binds. */
export type KeyCode = string;

export type MovementSlot = 'up' | 'down' | 'left' | 'right' | 'upLeft' | 'upRight';

export type SkillSlot = 'skill1' | 'skill2' | 'skill3' | 'skill4';

export type BindSlot = MovementSlot | SkillSlot;

export interface MovementKeyBinds {
  up: KeyCode;
  down: KeyCode;
  left: KeyCode;
  right: KeyCode;
  upLeft: KeyCode;
  upRight: KeyCode;
}

export interface SkillKeyBinds {
  skill1: KeyCode;
  skill2: KeyCode;
  skill3: KeyCode;
  skill4: KeyCode;
}

export interface KeyboardMouseConfig {
  keys?: {
    up?: KeyCode;
    down?: KeyCode;
    left?: KeyCode;
    right?: KeyCode;
    upLeft?: KeyCode;
    upRight?: KeyCode;
    skill1?: KeyCode;
    skill2?: KeyCode;
    skill3?: KeyCode;
    skill4?: KeyCode;
  };
  mouseButtonSwitch?: boolean;
}

type ConfigKeysKey = keyof NonNullable<KeyboardMouseConfig['keys']>;

export const MOVEMENT_SLOTS: MovementSlot[] = ['up', 'down', 'left', 'right', 'upLeft', 'upRight'];
export const SKILL_SLOTS: SkillSlot[] = ['skill1', 'skill2', 'skill3', 'skill4'];

const DEFAULT_MOVEMENT_BINDS: MovementKeyBinds = {
  up: 'KeyW',
  down: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  upLeft: 'KeyQ',
  upRight: 'KeyE',
};

const DEFAULT_SKILL_BINDS: SkillKeyBinds = {
  skill1: 'Digit1',
  skill2: 'Digit2',
  skill3: 'Digit3',
  skill4: 'Digit4',
};

const DEFAULT_CONFIG: KeyboardMouseConfig = {
  keys: {
    ...DEFAULT_MOVEMENT_BINDS,
    ...DEFAULT_SKILL_BINDS,
  },
  mouseButtonSwitch: false,
};

const SKILL_STORAGE_KEY = 'skillKeys';
const MOVEMENT_STORAGE_KEY = 'movementKeys';

export function keyCodeToLabel(code: string): string {
  if (code === 'Space') return 'Space';
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Numpad')) return `N${code.slice(6)}`;
  return code;
}

export function isBindableKey(code: string): boolean {
  if (!code || code === 'Escape' || code === 'Tab' || code === 'MetaLeft' || code === 'MetaRight') {
    return false;
  }
  return true;
}

export function reservedMovementCodes(binds: MovementKeyBinds): Set<string> {
  return new Set(Object.values(binds));
}

export function isReservedMovementKey(
  code: string,
  movementBinds: MovementKeyBinds = loadMovementKeys()
): boolean {
  return reservedMovementCodes(movementBinds).has(code);
}

export function isBindableSkillKey(
  code: string,
  movementBinds: MovementKeyBinds = loadMovementKeys()
): boolean {
  if (!isBindableKey(code)) return false;
  if (isReservedMovementKey(code, movementBinds)) return false;
  return true;
}

function dedupeSlots<T extends string>(
  binds: Record<T, string>,
  slots: T[],
  defaults: Record<T, string>
): Record<T, string> {
  const used = new Set<string>();
  const next = { ...binds };
  for (const slot of slots) {
    if (used.has(next[slot])) {
      next[slot] = defaults[slot];
    }
    used.add(next[slot]);
  }
  return next;
}

export function loadMovementKeys(): MovementKeyBinds {
  const stored = localStorage.getItem(MOVEMENT_STORAGE_KEY);
  if (!stored) return { ...DEFAULT_MOVEMENT_BINDS };
  try {
    const parsed = JSON.parse(stored) as Partial<MovementKeyBinds>;
    const binds: MovementKeyBinds = { ...DEFAULT_MOVEMENT_BINDS };
    for (const slot of MOVEMENT_SLOTS) {
      const code = parsed[slot];
      if (typeof code === 'string' && isBindableKey(code)) {
        binds[slot] = code;
      }
    }
    return dedupeSlots(binds, MOVEMENT_SLOTS, DEFAULT_MOVEMENT_BINDS);
  } catch {
    return { ...DEFAULT_MOVEMENT_BINDS };
  }
}

export function saveMovementKeys(binds: MovementKeyBinds) {
  localStorage.setItem(MOVEMENT_STORAGE_KEY, JSON.stringify(binds));
}

export function loadSkillKeys(): SkillKeyBinds {
  const movementBinds = loadMovementKeys();
  const stored = localStorage.getItem(SKILL_STORAGE_KEY);
  if (!stored) return { ...DEFAULT_SKILL_BINDS };
  try {
    const parsed = JSON.parse(stored) as Partial<SkillKeyBinds>;
    const binds: SkillKeyBinds = { ...DEFAULT_SKILL_BINDS };
    for (const slot of SKILL_SLOTS) {
      const code = parsed[slot];
      if (typeof code === 'string' && isBindableSkillKey(code, movementBinds)) {
        binds[slot] = code;
      }
    }
    return dedupeSlots(binds, SKILL_SLOTS, DEFAULT_SKILL_BINDS);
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

    const movementKeys = loadMovementKeys();
    const skillKeys = loadSkillKeys();
    this.configure({
      keys: { ...DEFAULT_CONFIG.keys, ...movementKeys, ...skillKeys },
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

  configureMovementKeys(binds: MovementKeyBinds) {
    saveMovementKeys(binds);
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

  getMovementKeys(): MovementKeyBinds {
    return {
      up: this.config.keys?.up ?? DEFAULT_MOVEMENT_BINDS.up,
      down: this.config.keys?.down ?? DEFAULT_MOVEMENT_BINDS.down,
      left: this.config.keys?.left ?? DEFAULT_MOVEMENT_BINDS.left,
      right: this.config.keys?.right ?? DEFAULT_MOVEMENT_BINDS.right,
      upLeft: this.config.keys?.upLeft ?? DEFAULT_MOVEMENT_BINDS.upLeft,
      upRight: this.config.keys?.upRight ?? DEFAULT_MOVEMENT_BINDS.upRight,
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
