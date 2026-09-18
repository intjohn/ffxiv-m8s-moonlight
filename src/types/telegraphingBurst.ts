import * as THREE from 'three';

export interface TelegraphingBurst {
  burst: () => void;
  show: () => void;
  hide: () => void;
  setPosition: (position: THREE.Vector3) => void;
  rotateTo: (angle: number) => void;
}
