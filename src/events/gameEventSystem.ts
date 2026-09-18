import { GenericEventSystem } from '@/utils/genericEventSystem';
import type { GameEventMap } from './gameEvents';

export class GameEventSystem extends GenericEventSystem<GameEventMap> {}

export const gameEventSystem = new GameEventSystem();
