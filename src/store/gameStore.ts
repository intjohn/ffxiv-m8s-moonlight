import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { z } from 'zod';
import { type PartyRoleName, partyRoleSchema } from '@/party/partyRole';
import { type InputDevice, loadInputDevice, saveInputDevice } from '@/controls/inputDevice';
import { type MovementMode, loadMovementMode, saveMovementMode } from '@/controls/movementMode';
import { clampTiltCamera, loadTiltCamera, saveTiltCamera } from '@/camera/tiltCamera';
import { loadDisableCameraPivot, saveDisableCameraPivot } from '@/controls/cameraPivot';
import { type BuffStateName } from '@/skills/buffState';
import { loadAudioVolume, saveAudioVolume } from '@/audio/audioVolume';
import { type TimelineId, timelineIdSchema } from '@/mechanisms/timelineCollection';
import { type StrategyId, strategyIdSchema } from '@/mechanisms/strategyCollection';
import { type TimelineOptions, timelineOptionsSchema } from '@/mechanisms/timelineOptions';

const GAME_MODE_STORAGE_KEY = 'gameMode';
const PLAYER_ROLE_STORAGE_KEY = 'playerRole';
const GAMEPAD_TRIGGER_MODE_STORAGE_KEY = 'gamepadTriggerMode';
const STRATEGY_STORAGE_KEY = 'spreadStrategy';
const TIMELINE_STORAGE_KEY = 'timeline';
const TIMELINE_OPTIONS_STORAGE_KEY = 'timelineOptions';

// Type of gamepad trigger mode
const gamepadTriggerModeSchema = z.enum(['oneClick', 'hold', 'both']);
export type GamepadTriggerMode = z.infer<typeof gamepadTriggerModeSchema>;

const DEFAULT_GAMEPAD_TRIGGER_MODE: GamepadTriggerMode = 'oneClick';

function loadGamepadTriggerMode(): GamepadTriggerMode {
  return gamepadTriggerModeSchema
    .catch(DEFAULT_GAMEPAD_TRIGGER_MODE)
    .parse(localStorage.getItem(GAMEPAD_TRIGGER_MODE_STORAGE_KEY));
}

function saveGamepadTriggerMode(gamepadTriggerMode: GamepadTriggerMode) {
  localStorage.setItem(GAMEPAD_TRIGGER_MODE_STORAGE_KEY, gamepadTriggerMode);
}

// Spread strategy
const DEFAULT_STRATEGY: StrategyId = 'Game8';

function loadStrategy(): StrategyId {
  return strategyIdSchema.catch(DEFAULT_STRATEGY).parse(localStorage.getItem(STRATEGY_STORAGE_KEY));
}

function saveStrategy(strategyId: StrategyId) {
  localStorage.setItem(STRATEGY_STORAGE_KEY, strategyId);
}

const DEFAULT_TIMELINE_OPTIONS: TimelineOptions = {};

function loadTimelineOptions(): TimelineOptions {
  try {
    const raw = localStorage.getItem(TIMELINE_OPTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_TIMELINE_OPTIONS;
    return timelineOptionsSchema.catch(DEFAULT_TIMELINE_OPTIONS).parse(JSON.parse(raw));
  } catch {
    return DEFAULT_TIMELINE_OPTIONS;
  }
}

function saveTimelineOptions(timelineOptions: TimelineOptions) {
  localStorage.setItem(TIMELINE_OPTIONS_STORAGE_KEY, JSON.stringify(timelineOptions));
}

// Type of game mode
const gameModeSchema = z.enum(['normal', 'advanced']);
export type GameMode = z.infer<typeof gameModeSchema>;

const DEFAULT_GAME_MODE: GameMode = 'normal';

function loadGameMode(): GameMode {
  return gameModeSchema.catch(DEFAULT_GAME_MODE).parse(localStorage.getItem(GAME_MODE_STORAGE_KEY));
}

function saveGameMode(gameMode: GameMode) {
  localStorage.setItem(GAME_MODE_STORAGE_KEY, gameMode);
}

// Type of game state
export type GameState = 'menu' | 'loading' | 'playing' | 'paused' | 'gameover';

// Party role
const DEFAULT_PLAYER_ROLE: PartyRoleName = 'MT';

function loadPlayerRole(): PartyRoleName {
  return partyRoleSchema
    .catch(DEFAULT_PLAYER_ROLE)
    .parse(localStorage.getItem(PLAYER_ROLE_STORAGE_KEY));
}

function savePlayerRole(role: PartyRoleName) {
  localStorage.setItem(PLAYER_ROLE_STORAGE_KEY, role);
}

function loadTimeline(): TimelineId {
  return timelineIdSchema.catch('Moonlight').parse(localStorage.getItem(TIMELINE_STORAGE_KEY));
}

function saveTimeline(timeline: TimelineId) {
  localStorage.setItem(TIMELINE_STORAGE_KEY, timeline);
}

export type PlayerState = {
  name: BuffStateName;
  remainSec: number;
};

type GameStoreState = {
  gameMode: GameMode;
  inputDevice: InputDevice;
  movementMode: MovementMode;
  disableCameraPivot: boolean;
  cameraTilt: number;
  gamepadTriggerMode: GamepadTriggerMode;
  audioVolume: number;
  strategyId: StrategyId;
  timelineOptions: TimelineOptions;
  gameState: GameState;
  logicFps: number;
  renderFps: number;
  countdown: number;
  playerDown: boolean;
  playerRole: PartyRoleName;
  playerStates: PlayerState[];
  timeline: TimelineId;
};

type GameStoreActions = {
  setGameMode: (gameMode: GameMode) => void;
  setInputDevice: (inputDevice: InputDevice) => void;
  setMovementMode: (movementMode: MovementMode) => void;
  setDisableCameraPivot: (disableCameraPivot: boolean) => void;
  setCameraTilt: (cameraTilt: number) => void;
  setGamepadTriggerMode: (gamepadTriggerMode: GamepadTriggerMode) => void;
  setAudioVolume: (audioVolume: number) => void;
  setStrategyId: (strategyId: StrategyId) => void;
  setTimelineOption: (timelineId: TimelineId, key: string, value: string | undefined) => void;
  setGameState: (gameState: GameState) => void;
  setLogicFps: (logicFps: number) => void;
  setRenderFps: (renderFps: number) => void;
  setCountdown: (countdown: number) => void;
  setPlayerDown: (down: boolean) => void;
  setPlayerRole: (role: PartyRoleName) => void;
  updatePlayerStates: (playerStates: PlayerState[]) => void;
  resetSession: () => void;
  setTimeline: (timeline: TimelineId) => void;
};

type GameStore = GameStoreState & GameStoreActions;

export const useGameStore = create(
  subscribeWithSelector<GameStore>(set => ({
    gameMode: loadGameMode(),
    inputDevice: loadInputDevice(),
    movementMode: loadMovementMode(),
    disableCameraPivot: loadDisableCameraPivot(),
    cameraTilt: loadTiltCamera(),
    gamepadTriggerMode: loadGamepadTriggerMode(),
    audioVolume: loadAudioVolume(),
    strategyId: loadStrategy(),
    timelineOptions: loadTimelineOptions(),
    gameState: 'menu',
    logicFps: 0,
    renderFps: 0,
    countdown: 0,
    playerDown: false,
    playerRole: loadPlayerRole(),
    playerStates: [],
    timeline: loadTimeline(),
    setGameMode: (gameMode: GameMode) => {
      saveGameMode(gameMode);
      set({ gameMode });
    },
    setInputDevice: (inputDevice: InputDevice) => {
      saveInputDevice(inputDevice);
      set({ inputDevice });
    },
    setMovementMode: (movementMode: MovementMode) => {
      saveMovementMode(movementMode);
      set({ movementMode });
    },
    setDisableCameraPivot: (disableCameraPivot: boolean) => {
      saveDisableCameraPivot(disableCameraPivot);
      set({ disableCameraPivot });
    },
    setCameraTilt: (cameraTilt: number) => {
      const clampedCameraTilt = clampTiltCamera(cameraTilt);
      saveTiltCamera(clampedCameraTilt);
      set({ cameraTilt: clampedCameraTilt });
    },
    setGamepadTriggerMode: (gamepadTriggerMode: GamepadTriggerMode) => {
      saveGamepadTriggerMode(gamepadTriggerMode);
      set({ gamepadTriggerMode });
    },
    setAudioVolume: (audioVolume: number) => {
      saveAudioVolume(audioVolume);
      set({ audioVolume });
    },
    setStrategyId: (strategyId: StrategyId) => {
      saveStrategy(strategyId);
      set({ strategyId });
    },
    setTimelineOption: (timelineId: TimelineId, key: string, value: string | undefined) => {
      set(state => {
        const prevForTimeline = { ...(state.timelineOptions[timelineId] ?? {}) };
        if (value === undefined) {
          delete prevForTimeline[key as keyof typeof prevForTimeline];
        } else {
          (prevForTimeline as Record<string, string>)[key] = value;
        }
        const timelineOptions: TimelineOptions = {
          ...state.timelineOptions,
          [timelineId]: prevForTimeline,
        };
        saveTimelineOptions(timelineOptions);
        return { timelineOptions };
      });
    },
    setGameState: (gameState: GameState) => set({ gameState }),
    setLogicFps: (logicFps: number) => set({ logicFps }),
    setRenderFps: (renderFps: number) => set({ renderFps }),
    setCountdown: (countdown: number) => set({ countdown }),
    setPlayerDown: (down: boolean) => set({ playerDown: down }),
    setPlayerRole: (role: PartyRoleName) => {
      savePlayerRole(role);
      set({ playerRole: role });
    },
    updatePlayerStates: (playerStates: PlayerState[]) => set({ playerStates }),
    setTimeline: (timeline: TimelineId) => {
      saveTimeline(timeline);
      set({ timeline });
    },
    resetSession: () =>
      set({
        logicFps: 0,
        renderFps: 0,
        countdown: 0,
        playerDown: false,
        playerStates: [],
      }),
  })),
);
