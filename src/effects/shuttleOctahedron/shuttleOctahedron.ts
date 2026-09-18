import * as THREE from 'three';
import { canvasTicker, type TickerData } from '@/ticker/ticker';

const BASE_RATIO = 0.65;
const HALF_BASE_RATIO = BASE_RATIO / 2;
const APEX_Z_RATIO = Math.sqrt(1 - HALF_BASE_RATIO * HALF_BASE_RATIO);
const WINDUP_Y_RATIO = 0.6;

const FACE_COUNT = 4;
const SPIN_SPEED = 0.6;
const FADING_SPEED = 1.2;
const WINDUP_ANGLE = THREE.MathUtils.degToRad(12);
const OPEN_ANGLE = Math.PI / 2;

const WINDUP_DURATION = 0.22;
const OPEN_DURATION = 0.18;
const HOLD_DURATION = 0.5;
const CLOSE_DURATION = 0.18;

export const FIRE_DELAY = WINDUP_DURATION;

const REST_ANGLE_FRONT = Math.atan2(APEX_Z_RATIO, -HALF_BASE_RATIO);
const REST_ANGLE_BACK = Math.atan2(-APEX_Z_RATIO, -HALF_BASE_RATIO);

const OPACITY = 0.8;

type FirePhase = 'idle' | 'windup' | 'opening' | 'hold' | 'closing';
type FadingState = 'in' | 'out' | 'idle';

function createTriangleGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([-HALF_BASE_RATIO, 0, 0, HALF_BASE_RATIO, 0, 0, 0, 1, 0]),
      3,
    ),
  );
  geometry.computeVertexNormals();
  return geometry;
}

function createFaceMaterial(color: number): THREE.Material {
  return new THREE.MeshPhysicalMaterial({
    color,
    opacity: 0,
    transparent: true,
    roughness: 0.1,
    metalness: 0,
    transmission: 0.5,
    ior: 1.5,
    thickness: 1.0,
    side: THREE.DoubleSide,
  });
}

function createWireframeMaterial(color: number): THREE.Material {
  return new THREE.MeshBasicMaterial({
    color,
    wireframe: true,
    transparent: true,
    opacity: 0,
  });
}

export interface ShuttleOctahedronOptions {
  onFadeInComplete?: () => void;
}

export class ShuttleOctahedron {
  readonly object: THREE.Group;

  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.Material;
  private readonly wireframeMaterial: THREE.Material;
  private readonly windupPivot: THREE.Group;
  private readonly spinGroup: THREE.Group;
  private readonly frontHinges: THREE.Group[] = [];

  private firePhase: FirePhase = 'idle';
  private fireElapsed = 0;
  private onFireCallback: (() => void) | null = null;
  private cleanupAnimation: (() => void) | null = null;
  private destroyed = false;
  private fadingState: FadingState = 'idle';
  private onFadeInComplete?: () => void;

  constructor(color: number, size: number, options: ShuttleOctahedronOptions = {}) {
    this.onFadeInComplete = options.onFadeInComplete;
    this.object = new THREE.Group();

    this.geometry = createTriangleGeometry();
    this.material = createFaceMaterial(color);
    this.wireframeMaterial = createWireframeMaterial(color);

    this.windupPivot = new THREE.Group();
    this.windupPivot.position.set(0, WINDUP_Y_RATIO * size, 0);
    this.object.add(this.windupPivot);

    this.spinGroup = new THREE.Group();
    this.spinGroup.position.set(0, -WINDUP_Y_RATIO * size, 0);
    this.windupPivot.add(this.spinGroup);

    const halfSide = HALF_BASE_RATIO * size;
    for (let i = 0; i < FACE_COUNT; i++) {
      const petalRoot = new THREE.Group();
      petalRoot.rotation.z = (i * Math.PI) / 2;
      this.spinGroup.add(petalRoot);

      const frontHinge = new THREE.Group();
      frontHinge.position.set(0, halfSide, 0);
      frontHinge.add(this.createFace(size, REST_ANGLE_FRONT));
      petalRoot.add(frontHinge);
      this.frontHinges.push(frontHinge);

      const backHinge = new THREE.Group();
      backHinge.position.set(0, halfSide, 0);
      backHinge.add(this.createFace(size, REST_ANGLE_BACK));
      petalRoot.add(backHinge);
    }
  }

  setPosition(position: THREE.Vector3): void {
    this.object.position.copy(position);
  }

  rotateTo(angle: number): void {
    this.object.rotation.y = angle;
  }

  getPosition(): THREE.Vector3 {
    return this.object.position.clone();
  }

  getRotation(): number {
    return this.object.rotation.y;
  }

  attach(parent: THREE.Object3D): void {
    if (this.destroyed) return;
    if (this.object.parent !== parent) {
      parent.add(this.object);
    }
    if (!this.cleanupAnimation) {
      this.cleanupAnimation = canvasTicker.add(data => this.animation(data));
    }
  }

  detach(): void {
    this.object.parent?.remove(this.object);
    if (this.cleanupAnimation) {
      this.cleanupAnimation();
      this.cleanupAnimation = null;
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.detach();
    this.geometry.dispose();
    this.material.dispose();
    this.wireframeMaterial.dispose();
    this.frontHinges.length = 0;
    this.object.clear();
  }

  fire(onFireCallback?: () => void): void {
    if (this.destroyed || this.firePhase !== 'idle') return;
    this.firePhase = 'windup';
    this.fireElapsed = 0;
    this.onFireCallback = onFireCallback || null;
  }

  fadeIn(onFadeInComplete?: () => void): void {
    if (this.destroyed) return;
    this.fadingState = 'in';
    this.onFadeInComplete = onFadeInComplete;
  }

  fadeOut(): void {
    if (this.destroyed) return;
    this.fadingState = 'out';
  }

  private createFace(size: number, restAngle: number): THREE.Group {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(this.geometry, this.material);
    mesh.scale.setScalar(size);
    mesh.rotation.x = restAngle;
    const wireframe = new THREE.Mesh(this.geometry, this.wireframeMaterial);
    wireframe.scale.setScalar(size);
    wireframe.rotation.x = restAngle;
    group.add(mesh);
    group.add(wireframe);
    return group;
  }

  private setFrontOpen(angle: number): void {
    for (const hinge of this.frontHinges) {
      hinge.rotation.x = -angle;
    }
  }

  private animation(tickerData: TickerData): void {
    if (this.fadingState === 'in') {
      this.object.visible = true;
      this.material.opacity = Math.min(
        this.material.opacity + FADING_SPEED * tickerData.delta,
        OPACITY,
      );
      this.wireframeMaterial.opacity = this.material.opacity;
      if (this.material.opacity >= OPACITY) {
        this.fadingState = 'idle';
        this.onFadeInComplete?.();
      }
    } else if (this.fadingState === 'out') {
      this.material.opacity = Math.max(this.material.opacity - FADING_SPEED * tickerData.delta, 0);
      this.wireframeMaterial.opacity = this.material.opacity;
      if (this.material.opacity <= 0) {
        this.fadingState = 'idle';
        this.object.visible = false;
      }
    }

    this.spinGroup.rotation.z += SPIN_SPEED * tickerData.delta;
    if (this.firePhase === 'idle') return;

    this.fireElapsed += tickerData.delta;
    switch (this.firePhase) {
      case 'windup': {
        const t = Math.min(this.fireElapsed / WINDUP_DURATION, 1);
        this.windupPivot.rotation.x = WINDUP_ANGLE * Math.sin(t * Math.PI);
        if (t >= 1) {
          this.windupPivot.rotation.x = 0;
          this.firePhase = 'opening';
          this.fireElapsed = 0;
          if (this.onFireCallback) {
            this.onFireCallback();
            this.onFireCallback = null;
          }
        }
        break;
      }
      case 'opening': {
        const t = Math.min(this.fireElapsed / OPEN_DURATION, 1);
        this.setFrontOpen(THREE.MathUtils.smootherstep(t, 0, 1) * OPEN_ANGLE);
        if (t >= 1) {
          this.setFrontOpen(OPEN_ANGLE);
          this.firePhase = 'hold';
          this.fireElapsed = 0;
        }
        break;
      }
      case 'hold': {
        if (this.fireElapsed >= HOLD_DURATION) {
          this.firePhase = 'closing';
          this.fireElapsed = 0;
        }
        break;
      }
      case 'closing': {
        const t = Math.min(this.fireElapsed / CLOSE_DURATION, 1);
        this.setFrontOpen((1 - THREE.MathUtils.smootherstep(t, 0, 1)) * OPEN_ANGLE);
        if (t >= 1) {
          this.setFrontOpen(0);
          this.firePhase = 'idle';
          this.fireElapsed = 0;
        }
        break;
      }
    }
  }
}
