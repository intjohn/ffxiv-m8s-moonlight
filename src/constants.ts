// Animation
export const LOGIC_FPS = 60;
export const LOGIC_STEP = 1 / LOGIC_FPS;
export const MAX_DELTA = 0.25;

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
export const MOUSE_ZOOM_FACTOR = 50;

// Gamepad
// Speed factor of movement stick
export const GAMEPAD_LS_SPEED = 0.1;
// Threshold in seconds, to distinguish between hold and click on trigger buttons
export const GAMEPAD_TRIGGER_HOLD_THRESHOLD = 0.3;
// Zooming factor for gamepad cam stick
export const GAMEPAD_CAM_ZOOM_FACTOR = 2000;

// Field
export const FIELD_RADIUS = 14;
export const DANGER_ZONE_WIDTH = 2;
export const DANGER_ZONE_RADIUS = FIELD_RADIUS - DANGER_ZONE_WIDTH;
export const GROUND_MARK_HEIGHT = 0.1;
export const FLOW_MARK_HEIGHT = 4.5;

// Movement
export const PC_MOVE_SPEED = 5.4;
export const PC_BACKOFF_SPEED = PC_MOVE_SPEED * 0.6;
export const PC_ROTATE_SPEED = 2.25;
export const NPC_MOVE_SPEED = 0.09;
/** Per-frame upward impulse on jump takeoff (~1.35 peak, ~0.5s airtime at 60fps). */
export const PC_JUMP_SPEED = 0.18;
export const PC_JUMP_GRAVITY = 0.012;

// Combat
export const MAX_HP = 10000;
export const PINK_AOE_DAMAGE = 7000;
export const STACK_TOTAL_DAMAGE = 27000;
export const CLEAVE_DAMAGE = 7000;
export const POST_PATCH_HEAL = 5000;
export const PINK_CIRCLE_RADIUS = 6.4;
export const STACK_CIRCLE_RADIUS = 6.4;
export const ORB_START_Y = 1.2;

// Colors
export const CHARACTER_COLOR_BLUE = 0x135cc4;
export const CHARACTER_COLOR_RED = 0xff6b6b;
export const CHARACTER_COLOR_GREEN = 0x26ae34;
export const BOSS_TARGET_CIRCLE_COLOR = 0xff0022;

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

export const BOSS_TARGET_CIRCLE_RADIUS = 2.25;
export const BOSS_TARGET_CIRCLE_THICKNESS = 0.05;

// NPC
export const RANDOM_NPC_STACK_RADIUS = 1;

// Audio
export const DEFAULT_AUDIO_VOLUME = 75; // 75%
export const MAX_AUDIO_VOLUME = 100; // 100%
export const MIN_AUDIO_VOLUME = 0; // 0%
