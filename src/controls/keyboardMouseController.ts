import { ControllerBase } from './controllerBase.ts';
import type { ControllerRotation } from './controllerBase.ts';

/** Any KeyboardEvent.code string usable for key binds. */
export type KeyCode = string;

export type KeyModifier = 'shift' | 'alt' | 'ctrl' | 'cmd';

/** Skill bind: bare code (`Digit1`) or composite (`Shift+Digit1`). */
export type SkillKeyBind = string;

export type MovementSlot = 'up' | 'down' | 'left' | 'right' | 'upLeft' | 'upRight';

export type SkillSlot = 'skill1' | 'skill2' | 'skill3' | 'skill4' | 'ability1' | 'ability2';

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
  skill1: SkillKeyBind;
  skill2: SkillKeyBind;
  skill3: SkillKeyBind;
  skill4: SkillKeyBind;
  ability1: SkillKeyBind;
  ability2: SkillKeyBind;
}

export interface SkillBindLabelParts {
  modPrefix?: string;
  key: string;
}

export interface KeyboardMouseConfig {
  keys?: {
    up?: KeyCode;
    down?: KeyCode;
    left?: KeyCode;
    right?: KeyCode;
    upLeft?: KeyCode;
    upRight?: KeyCode;
    skill1?: SkillKeyBind;
    skill2?: SkillKeyBind;
    skill3?: SkillKeyBind;
    skill4?: SkillKeyBind;
    ability1?: SkillKeyBind;
    ability2?: SkillKeyBind;
  };
  mouseButtonSwitch?: boolean;
}

type ConfigKeysKey = keyof NonNullable<KeyboardMouseConfig['keys']>;

export const MOVEMENT_SLOTS: MovementSlot[] = ['up', 'down', 'left', 'right', 'upLeft', 'upRight'];
export const SKILL_SLOTS: SkillSlot[] = ['skill1', 'skill2', 'skill3', 'skill4', 'ability1', 'ability2'];

const MODIFIER_PREFIX: Record<KeyModifier, string> = {
  shift: 'Shift',
  alt: 'Alt',
  ctrl: 'Ctrl',
  cmd: 'Cmd',
};

const MODIFIER_LABEL: Record<KeyModifier, string> = {
  shift: 'S-',
  alt: 'M-',
  ctrl: 'C-',
  cmd: 'Cmd-',
};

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
  ability1: 'Digit5',
  ability2: 'Digit6',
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

export function isModifierKeyCode(code: string): boolean {
  return (
    code.startsWith('Shift') ||
    code.startsWith('Control') ||
    code.startsWith('Alt') ||
    code.startsWith('Meta')
  );
}

export function isBindableKey(code: string): boolean {
  if (
    !code ||
    code === 'Escape' ||
    code === 'Tab' ||
    code === 'Space' ||
    isModifierKeyCode(code)
  ) {
    return false;
  }
  return true;
}

export function parseSkillBind(bind: string): { mod?: KeyModifier; code: string } | null {
  if (!bind) return null;
  const plus = bind.indexOf('+');
  if (plus === -1) {
    return { code: bind };
  }
  const prefix = bind.slice(0, plus);
  const code = bind.slice(plus + 1);
  const entry = (Object.entries(MODIFIER_PREFIX) as [KeyModifier, string][]).find(
    ([, label]) => label === prefix
  );
  if (!entry || !code) return null;
  return { mod: entry[0], code };
}

export function serializeSkillBind(code: string, mod?: KeyModifier): SkillKeyBind {
  if (!mod) return code;
  return `${MODIFIER_PREFIX[mod]}+${code}`;
}

export function skillBindEquals(a: string, b: string): boolean {
  return a === b;
}

export function skillBindToLabelParts(bind: string): SkillBindLabelParts {
  const parsed = parseSkillBind(bind);
  if (!parsed) return { key: bind };
  const key = keyCodeToLabel(parsed.code);
  if (!parsed.mod) return { key };
  return { modPrefix: MODIFIER_LABEL[parsed.mod], key };
}

export function skillBindToLabel(bind: string): string {
  const { modPrefix, key } = skillBindToLabelParts(bind);
  return modPrefix ? `${modPrefix}${key}` : key;
}

export function renderSkillBindLabel(el: HTMLElement, bind: string) {
  const { modPrefix, key } = skillBindToLabelParts(bind);
  el.replaceChildren();
  if (modPrefix) {
    const mod = document.createElement('span');
    mod.className = 'key-mod';
    mod.textContent = modPrefix;
    el.appendChild(mod);
  }
  const base = document.createElement('span');
  base.className = 'key-base';
  base.textContent = key;
  el.appendChild(base);
}

function eventModifier(e: KeyboardEvent): KeyModifier | null {
  const count = [e.shiftKey, e.altKey, e.ctrlKey, e.metaKey].filter(Boolean).length;
  if (count === 0) return null;
  if (count > 1) return null;
  if (e.shiftKey) return 'shift';
  if (e.altKey) return 'alt';
  if (e.ctrlKey) return 'ctrl';
  if (e.metaKey) return 'cmd';
  return null;
}

/** Build a skill bind from a keydown. Returns null for modifier-only or multi-modifier presses. */
export function skillBindFromEvent(e: KeyboardEvent): SkillKeyBind | null {
  if (isModifierKeyCode(e.code)) return null;
  const modsHeld = [e.shiftKey, e.altKey, e.ctrlKey, e.metaKey].filter(Boolean).length;
  if (modsHeld > 1) return null;
  const mod = eventModifier(e) ?? undefined;
  if (!isBindableKey(e.code)) return null;
  return serializeSkillBind(e.code, mod);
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
  bind: string,
  movementBinds: MovementKeyBinds = loadMovementKeys()
): boolean {
  const parsed = parseSkillBind(bind);
  if (!parsed) return false;
  if (!isBindableKey(parsed.code)) return false;
  // Bare binds cannot collide with movement; composites may reuse a movement base key.
  if (!parsed.mod && isReservedMovementKey(parsed.code, movementBinds)) return false;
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

function isSkillSlot(key: string): key is SkillSlot {
  return (SKILL_SLOTS as string[]).includes(key);
}

function isMovementSlotKey(key: string): key is MovementSlot {
  return (MOVEMENT_SLOTS as string[]).includes(key);
}

export class KeyboardMouseController extends ControllerBase {
  private movementMapping = new Map<string, [() => void, () => void]>();
  private skillMapping = new Map<string, [() => void, () => void]>();
  /** Base key code → skill handler armed on keydown (for reliable keyup). */
  private armedSkills = new Map<string, [() => void, () => void]>();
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
      ability1: [this._onBtnAbility1Pressed, this._onBtnAbility1Released],
      ability2: [this._onBtnAbility2Pressed, this._onBtnAbility2Released],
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
      ability1: this.config.keys?.ability1 ?? DEFAULT_SKILL_BINDS.ability1,
      ability2: this.config.keys?.ability2 ?? DEFAULT_SKILL_BINDS.ability2,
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

      if (e.code === 'Space') {
        e.preventDefault();
        this._onBtnJumpPressed();
        return;
      }

      const skillBind = skillBindFromEvent(e);
      if (skillBind) {
        const skillHandler = this.skillMapping.get(skillBind);
        if (skillHandler) {
          e.preventDefault();
          this.armedSkills.set(e.code, skillHandler);
          skillHandler[0]();
        }
      }

      const moveHandler = this.movementMapping.get(e.code);
      if (moveHandler) {
        e.preventDefault();
        moveHandler[0]();
      }
    });

    document.addEventListener('keyup', (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        this._onBtnJumpReleased();
        return;
      }

      const armed = this.armedSkills.get(e.code);
      if (armed) {
        this.armedSkills.delete(e.code);
        armed[1]();
      }

      const moveHandler = this.movementMapping.get(e.code);
      if (moveHandler) moveHandler[1]();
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
      this.movementMapping.clear();
      this.skillMapping.clear();
      this.armedSkills.clear();
      for (const [key, value] of Object.entries(nextKeys)) {
        if (!value) continue;
        const k = key as ConfigKeysKey;
        const handlers = this.configKeysKeyMapping[k];
        if (isSkillSlot(k)) {
          this.skillMapping.set(value, handlers);
        } else if (isMovementSlotKey(k)) {
          this.movementMapping.set(value, handlers);
        }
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
