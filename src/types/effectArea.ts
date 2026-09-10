import * as THREE from 'three';

export interface EffectArea {
  isInArea: (position: THREE.Vector3) => boolean;
}
