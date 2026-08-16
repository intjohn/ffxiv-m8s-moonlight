import { create } from 'zustand';
import { z } from 'zod';
import { type PartyRoleName, partyRoleCatchSchema } from '@/party/partyRole';
import { type InputDevice, loadInputDevice, saveInputDevice } from '@/controls/inputDevice';
import { type MovementMode, loadMovementMode, saveMovementMode } from '@/controls/movementMode';

const GAME_MODE_STORAGE_KEY = 'gameMode';
const PLAYER_ROLE_STORAGE_KEY = 'playerRole';

// Type of game mode
const gameModeSchema = z.enum(['normal', 'advanced']);
export type GameMode = z.infer<typeof gameModeSchema>;

function loadGameMode(): GameMode {
  return gameModeSchema.parse(localStorage.getItem(GAME_MODE_STORAGE_KEY));
}

function saveGameMode(gameMode: GameMode) {
  localStorage.setItem(GAME_MODE_STORAGE_KEY, gameMode);
}

// Type of game state
export type GameState = 'menu' | 'playing' | 'paused' | 'gameover';

function loadPlayerRole(): PartyRoleName {
  return partyRoleCatchSchema.parse(localStorage.getItem(PLAYER_ROLE_STORAGE_KEY));
}

function savePlayerRole(role: PartyRoleName) {
  localStorage.setItem(PLAYER_ROLE_STORAGE_KEY, role);
}

type GameStoreState = {
  gameMode: GameMode;
  inputDevice: InputDevice;
  movementMode: MovementMode;
  gameState: GameState;
  countdown: number;
  playerDown: boolean;
  playerRole: PartyRoleName;
};

type GameStoreActions = {
  setGameMode: (gameMode: GameMode) => void;
  setInputDevice: (inputDevice: InputDevice) => void;
  setMovementMode: (movementMode: MovementMode) => void;
  setGameState: (gameState: GameState) => void;
  setCountdown: (countdown: number) => void;
  setPlayerDown: (down: boolean) => void;
  setPlayerRole: (role: PartyRoleName) => void;
};

type GameStore = GameStoreState & GameStoreActions;

export const useGameStore = create<GameStore>((set) => ({
  gameMode: loadGameMode(),
  inputDevice: loadInputDevice(),
  movementMode: loadMovementMode(),
  gameState: 'menu',
  countdown: 0,
  playerDown: false,
  playerRole: loadPlayerRole(),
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
  setGameState: (gameState: GameState) => set({ gameState }),
  setCountdown: (countdown: number) => set({ countdown }),
  setPlayerDown: (down: boolean) => set({ playerDown: down }),
  setPlayerRole: (role: PartyRoleName) => {
    savePlayerRole(role);
    set({ playerRole: role });
  },
}));
