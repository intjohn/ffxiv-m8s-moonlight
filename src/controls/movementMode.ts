const STORAGE_KEY = 'movementMode';

export type MovementMode = 'standard' | 'legacy';

const DEFAULT_MODE: MovementMode = 'standard';

export function loadMovementMode(): MovementMode {
  return localStorage.getItem(STORAGE_KEY) === 'legacy' ? 'legacy' : DEFAULT_MODE;
}

export function saveMovementMode(mode: MovementMode) {
  localStorage.setItem(STORAGE_KEY, mode);
}
