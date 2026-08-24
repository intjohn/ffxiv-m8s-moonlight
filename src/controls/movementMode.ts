import { z } from 'zod';

const STORAGE_KEY = 'movementMode';

const movementModeSchema = z.enum(['standard', 'legacy']);
export type MovementMode = z.infer<typeof movementModeSchema>;

const DEFAULT_MODE: MovementMode = 'standard';
const movementModeCatchSchema = movementModeSchema.catch(DEFAULT_MODE);

export function loadMovementMode(): MovementMode {
  return movementModeCatchSchema.parse(localStorage.getItem(STORAGE_KEY));
}

export function saveMovementMode(mode: MovementMode) {
  localStorage.setItem(STORAGE_KEY, mode);
}
