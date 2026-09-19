import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { z } from 'zod';
import { type PartyRoleName, partyRoleSchema } from '@/party/partyRole';
import { type InputDevice, loadInputDevice, saveInputDevice } from '@/controls/inputDevice';
import { type MovementMode, loadMovementMode, saveMovementMode } from '@/controls/movementMode';
import { clampTiltCamera, loadTiltCamera, saveTiltCamera } from '@/camera/tiltCamera';
import { loadDisableCameraPivot, saveDisableCameraPivot } from '@/controls/cameraPivot';
import {
  type SpreadStrategy,
  spreadStrategySchema,
} from '@/mechanisms/beckonMoonlight/npcStrategy';
import { type BuffStateName } from '@/skills/buffState';
import { loadAudioVolume, saveAudioVolume } from '@/audio/audioVolume';
import { type M8sTimeline } from '@/mechanisms/m8sTimeline';

const GAME_MODE_STORAGE_KEY = 'gameMode';
const PLAYER_ROLE_STORAGE_KEY = 'playerRole';
const GAMEPAD_TRIGGER_MODE_STORAGE_KEY = 'gamepadTriggerMode';
const FORCE_SECOND_PATCH_STORAGE_KEY = 'forceSecondPatch';
const SPREAD_STRATEGY_STORAGE_KEY = 'spreadStrategy';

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
const DEFAULT_SPREAD_STRATEGY: SpreadStrategy = 'Game8';

function loadSpreadStrategy(): SpreadStrategy {
  return spreadStrategySchema
    .catch(DEFAULT_SPREAD_STRATEGY)
    .parse(localStorage.getItem(SPREAD_STRATEGY_STORAGE_KEY));
}

function saveSpreadStrategy(spreadStrategy: SpreadStrategy) {
  localStorage.setItem(SPREAD_STRATEGY_STORAGE_KEY, spreadStrategy);
}

// Force second patch

function loadForceSecondPatch(): boolean {
  return z
    .enum(['true', 'True', 'TRUE'])
    .transform(value => value.toLowerCase() === 'true')
    .catch(false)
    .parse(localStorage.getItem(FORCE_SECOND_PATCH_STORAGE_KEY));
}

function saveForceSecondPatch(forceSecondPatch: boolean) {
  localStorage.setItem(FORCE_SECOND_PATCH_STORAGE_KEY, forceSecondPatch.toString());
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
  spreadStrategy: SpreadStrategy;
  forceSecondPatch: boolean;
  gameState: GameState;
  logicFps: number;
  renderFps: number;
  countdown: number;
  playerDown: boolean;
  playerRole: PartyRoleName;
  playerStates: PlayerState[];
  timeline: M8sTimeline;
};

type GameStoreActions = {
  setGameMode: (gameMode: GameMode) => void;
  setInputDevice: (inputDevice: InputDevice) => void;
  setMovementMode: (movementMode: MovementMode) => void;
  setDisableCameraPivot: (disableCameraPivot: boolean) => void;
  setCameraTilt: (cameraTilt: number) => void;
  setGamepadTriggerMode: (gamepadTriggerMode: GamepadTriggerMode) => void;
  setAudioVolume: (audioVolume: number) => void;
  setSpreadStrategy: (spreadStrategy: SpreadStrategy) => void;
  setForceSecondPatch: (forceSecondPatch: boolean) => void;
  setGameState: (gameState: GameState) => void;
  setLogicFps: (logicFps: number) => void;
  setRenderFps: (renderFps: number) => void;
  setCountdown: (countdown: number) => void;
  setPlayerDown: (down: boolean) => void;
  setPlayerRole: (role: PartyRoleName) => void;
  updatePlayerStates: (playerStates: PlayerState[]) => void;
  resetSession: () => void;
  setTimeline: (timeline: M8sTimeline) => void;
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
    spreadStrategy: loadSpreadStrategy(),
    forceSecondPatch: loadForceSecondPatch(),
    gameState: 'menu',
    logicFps: 0,
    renderFps: 0,
    countdown: 0,
    playerDown: false,
    playerRole: loadPlayerRole(),
    playerStates: [],
    timeline: 'Moonlight',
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
    setSpreadStrategy: (spreadStrategy: SpreadStrategy) => {
      saveSpreadStrategy(spreadStrategy);
      set({ spreadStrategy });
    },
    setForceSecondPatch: (forceSecondPatch: boolean) => {
      saveForceSecondPatch(forceSecondPatch);
      set({ forceSecondPatch });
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
    setTimeline: (timeline: M8sTimeline) => set({ timeline }),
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
