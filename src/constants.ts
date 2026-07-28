// Camera
export const DEFAULT_CAMERA_DISTANCE = 30;
export const CAMERA_DISTANCE_MIN = 8;
export const CAMERA_DISTANCE_MAX = 50;
export const CAMERA_ZOOM_STEP = 0.15;
export const CAMERA_ZOOM_LERP_FACTOR = 0.1;
export const DEFAULT_CAMERA_VERTICAL_ANGLE = Math.PI / 6;
export const DEFAULT_CAMERA_HORIZONTAL_ANGLE = 0;
export const CAMERA_LOOK_AT_Y = 1;
export const CAMERA_HEIGHT_BIAS = 0;
export const CAMERA_TILT_MIN = 0;
export const CAMERA_TILT_MAX = 10;
export const CAMERA_TILT_UNIT = 0.5;
export const CAMERA_ROTATION_SCALE = 0.003;

// Gamepad
export const GAMEPAD_LS_SPEED = 0.1;

// Field
export const FIELD_RADIUS = 14;
export const DANGER_ZONE_WIDTH = 2;
export const DANGER_ZONE_RADIUS = FIELD_RADIUS - DANGER_ZONE_WIDTH;

// Movement
export const PC_MOVE_SPEED = 4.5;
export const PC_BACKOFF_SPEED = PC_MOVE_SPEED * 0.6;
export const PC_ROTATE_SPEED = 2.25;
export const NPC_MOVE_SPEED = 0.1;
/** Per-frame upward impulse on jump takeoff (~1.35 peak, ~0.5s airtime at 60fps). */
export const PC_JUMP_SPEED = 0.18;
export const PC_JUMP_GRAVITY = 0.012;

// Combat
export const MAX_HP = 10000;
export const PINK_AOE_DAMAGE = 7000;
export const STACK_TOTAL_DAMAGE = 27000;
export const CLEAVE_DAMAGE = 7000;
export const POST_PATCH_HEAL = 5000;
export const PINK_CIRCLE_RADIUS = 5.5;
export const STACK_CIRCLE_RADIUS = 5.5;
export const ORB_START_Y = 1.2;

// Colors
export const CHARACTER_COLOR_BLUE = 0x135cc4;
export const CHARACTER_COLOR_RED = 0xff6b6b;
export const CHARACTER_COLOR_GREEN = 0x26ae34;

export const PARTY_ROLES = {
  MT: { description: 'Main Tank', color: CHARACTER_COLOR_BLUE },
  ST: { description: 'Sub Tank', color: CHARACTER_COLOR_BLUE },
  H1: { description: 'Healer 1', color: CHARACTER_COLOR_GREEN },
  H2: { description: 'Healer 2', color: CHARACTER_COLOR_GREEN },
  D1: { description: 'DPS 1', color: CHARACTER_COLOR_RED },
  D2: { description: 'DPS 2', color: CHARACTER_COLOR_RED },
  D3: { description: 'DPS 3', color: CHARACTER_COLOR_RED },
  D4: { description: 'DPS 4', color: CHARACTER_COLOR_RED },
} as const;

export type PartyRoleName = keyof typeof PARTY_ROLES;
export const ALL_ROLES: PartyRoleName[] = ['MT', 'ST', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];

export const DPS_ROLES: PartyRoleName[] = ['D1', 'D2', 'D3', 'D4'];
export const TANK_HEALER_ROLES: PartyRoleName[] = ['MT', 'ST', 'H1', 'H2'];

export type Cardinal = 'N' | 'E' | 'S' | 'W';
export type SwordSide = 'left' | 'right';
export type MarkType = 'pink' | 'stack' | null;

export const CARDINALS: Cardinal[] = ['N', 'E', 'S', 'W'];

export const CARDINAL_POSITIONS: Record<Cardinal, { x: number; z: number }> = {
  N: { x: 0, z: -FIELD_RADIUS * 0.95 },
  E: { x: FIELD_RADIUS * 0.95, z: 0 },
  S: { x: 0, z: FIELD_RADIUS * 0.95 },
  W: { x: -FIELD_RADIUS * 0.95, z: 0 },
};

// Default starting positions (near boss center)
export const DEFAULT_ROLE_POSITIONS: Record<PartyRoleName, { x: number; z: number; rotation: number }> = {
  MT: { x: -1.5, z: 0, rotation: Math.PI / 2 },
  ST: { x: 1.5, z: 0, rotation: -Math.PI / 2 },
  H1: { x: -2, z: -1.5, rotation: Math.PI / 4 },
  H2: { x: 2.5, z: 0, rotation: -Math.PI / 2 },
  D1: { x: -1.5, z: 2, rotation: -Math.PI / 4 },
  D2: { x: 1.5, z: 2, rotation: -Math.PI / 4 },
  D3: { x: -3, z: 0, rotation: Math.PI / 2 },
  D4: { x: 2, z: -2, rotation: 0 },
};

export const TH_SPREAD_ORDER: PartyRoleName[] = ['MT', 'H1', 'ST', 'H2'];
export const DPS_SPREAD_ORDER: PartyRoleName[] = ['D3', 'D1', 'D2', 'D4'];
