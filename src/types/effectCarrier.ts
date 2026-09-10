import * as THREE from 'three';

export interface EffectCarrier {
  addGroundEffect: (effect: THREE.Object3D) => void;
  removeGroundEffect: (effect: THREE.Object3D) => void;
  addHeadEffect: (effect: THREE.Object3D) => void;
  removeHeadEffect: (effect: THREE.Object3D) => void;
  getPosition: () => THREE.Vector3;
}
