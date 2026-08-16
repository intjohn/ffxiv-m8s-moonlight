import * as THREE from 'three';
import type { FloatingCombatTextManager } from "@/combat/floatingCombatText";
import type { Character } from './character/character.ts';
import { Arena } from '@/scene/arena.ts';
import { ProjectileSystem } from './combat/projectileSystem.ts';

export type GameDifficulty = 'normal' | 'advanced';

export interface GameContext {
  gameMode: {
    difficulty: GameDifficulty;
  }
  gameState: {
    isPlaying: boolean;
  }
  camera: {
    horizontalAngle: number;
    position: THREE.Vector3;
  };
  scene: THREE.Scene | null;
  arena: Arena | null;
  projectileSystem: ProjectileSystem | null;
  floatingCombatTextManager: FloatingCombatTextManager | null;
  player: Character | null;
}
