import * as THREE from 'three';
import { FloatingCombatKind, FloatingCombatTextManager } from "./scene/floatingCombatText";

export interface GameContext {
  camera: {
    horizontalAngle: number;
    position: THREE.Vector3;
  };
  floatingCombatTextManager: FloatingCombatTextManager | null;
  playFloatingCombatText: (parent: THREE.Object3D, amount: number, kind: FloatingCombatKind) => void;
}

export const gameContext: GameContext = {
  camera: {
    horizontalAngle: 0,
    position: new THREE.Vector3(0, 0, 0),
  },
  floatingCombatTextManager: null,
  playFloatingCombatText: (parent: THREE.Object3D, amount: number, kind: FloatingCombatKind) => {
    if (!gameContext.floatingCombatTextManager) {
      gameContext.floatingCombatTextManager = new FloatingCombatTextManager();
    }
    gameContext.floatingCombatTextManager.playFloatingCombatText(parent, amount, kind);
  },
}