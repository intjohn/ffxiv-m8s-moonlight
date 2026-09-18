import * as THREE from 'three';
import { GROUND_MARK_HEIGHT } from '@/constants';
import { canvasTicker, type TickerData } from '@/ticker/ticker';
import { TetherTarget } from '@/types/tetherTarget';

export type PositionSource = TetherTarget | THREE.Vector3;

const WAVE_OPACITY = 0.85;
const ARROW_OPACITY = 0.95;

const SEGMENTS = 48;
const WAVE_PERIODS = 3;
const WAVE_AMPLITUDE = 0.05;
const WAVE_SPEED = 10;
const RIBBON_HALF_WIDTH = 0.1;
const MIN_LENGTH = 0.45;

const MAX_ARROWS = 24;
const ARROW_SPACING = 1.25;
const ARROW_END_MARGIN = 0.7;
const ARROW_MID_GAP = 0.3;
const ARROW_HEIGHT = 1;
const ARROW_WIDTH = 0.65;
const ARROW_NOTCH = 0.35;

function readPosition(source: PositionSource, out: THREE.Vector3): THREE.Vector3 {
  if (source instanceof THREE.Vector3) {
    out.copy(source);
  } else {
    out.copy(source.getTetherPosition());
  }
  out.y = Math.max(out.y, GROUND_MARK_HEIGHT);
  return out;
}

function createRibbonGeometry(): THREE.BufferGeometry {
  const vertexCount = (SEGMENTS + 1) * 2;
  const positions = new Float32Array(vertexCount * 3);
  const indices = new Uint16Array(SEGMENTS * 6);
  for (let i = 0; i < SEGMENTS; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    const offset = i * 6;
    indices[offset] = a;
    indices[offset + 1] = b;
    indices[offset + 2] = c;
    indices[offset + 3] = b;
    indices[offset + 4] = d;
    indices[offset + 5] = c;
  }
  const geometry = new THREE.BufferGeometry();
  const positionAttr = new THREE.BufferAttribute(positions, 3);
  positionAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positionAttr);
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.boundingSphere = new THREE.Sphere();
  return geometry;
}

function createArrowGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -ARROW_HEIGHT);
  shape.lineTo(-ARROW_WIDTH / 2, 0);
  shape.lineTo(0, -ARROW_NOTCH);
  shape.lineTo(ARROW_WIDTH / 2, 0);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function createEffectMaterial(color: number, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export class WaveTether {
  readonly object: THREE.Group;

  private sourceA: PositionSource | null = null;
  private sourceB: PositionSource | null = null;
  private readonly ribbonGeometry: THREE.BufferGeometry;
  private readonly ribbonMesh: THREE.Mesh;
  private readonly ribbonMaterial: THREE.MeshBasicMaterial;
  private readonly arrowGeometry: THREE.ShapeGeometry;
  private readonly arrowMaterial: THREE.MeshBasicMaterial;
  private readonly arrows: THREE.Mesh[] = [];

  private enhanced = false;
  private cleanupAnimation: (() => void) | null = null;
  private destroyed = false;
  private waveAmplitude = WAVE_AMPLITUDE;

  private readonly posA = new THREE.Vector3();
  private readonly posB = new THREE.Vector3();
  private readonly delta = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();
  private readonly perp = new THREE.Vector3();
  private readonly point = new THREE.Vector3();
  private readonly tangent = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();

  constructor(
    private readonly color: number,
    private readonly enhancedColor: number,
    private readonly enhancedThreshold: number,
  ) {
    this.object = new THREE.Group();

    this.ribbonMaterial = createEffectMaterial(color, WAVE_OPACITY);
    this.ribbonGeometry = createRibbonGeometry();
    this.ribbonMesh = new THREE.Mesh(this.ribbonGeometry, this.ribbonMaterial);
    this.object.add(this.ribbonMesh);

    this.arrowMaterial = createEffectMaterial(color, ARROW_OPACITY);
    this.arrowGeometry = createArrowGeometry();
    for (let i = 0; i < MAX_ARROWS; i++) {
      const arrow = new THREE.Mesh(this.arrowGeometry, this.arrowMaterial);
      arrow.visible = false;
      this.arrows.push(arrow);
      this.object.add(arrow);
    }
  }

  isEnhanced(): boolean {
    return this.enhanced;
  }

  setEnhanced(enhanced: boolean): void {
    this.enhanced = enhanced;
    this.waveAmplitude = enhanced ? 0 : WAVE_AMPLITUDE;
    this.ribbonMaterial.color.set(enhanced ? this.enhancedColor : this.color);
    this.arrowMaterial.color.set(enhanced ? this.enhancedColor : this.color);
    if (!enhanced) {
      for (const arrow of this.arrows) {
        arrow.visible = false;
      }
    }
  }

  attach(parent: THREE.Object3D, sourceA: PositionSource, sourceB: PositionSource): void {
    if (this.destroyed) return;
    if (this.object.parent !== parent) {
      this.object.parent?.remove(this.object);
      parent.add(this.object);
    }
    this.sourceA = sourceA;
    this.sourceB = sourceB;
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
    this.sourceA = null;
    this.sourceB = null;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.detach();
    this.ribbonGeometry.dispose();
    this.arrowGeometry.dispose();
    this.ribbonMaterial.dispose();
    this.arrowMaterial.dispose();
    this.object.clear();
  }

  private animation(tickerData: TickerData): void {
    if (!this.sourceA || !this.sourceB) return;
    readPosition(this.sourceA, this.posA);
    readPosition(this.sourceB, this.posB);
    this.delta.subVectors(this.posB, this.posA);
    const length = this.delta.length();
    if (length < MIN_LENGTH * 0.5) {
      this.ribbonMesh.visible = false;
      this.hideArrows();
      return;
    }

    if (!this.enhanced && length < this.enhancedThreshold) {
      this.setEnhanced(true);
    }
    if (this.enhanced && length >= this.enhancedThreshold) {
      this.setEnhanced(false);
    }

    this.ribbonMesh.visible = true;
    this.dir.copy(this.delta).divideScalar(length);
    this.perp.set(-this.dir.z, 0, this.dir.x);
    if (this.perp.lengthSq() < 1e-8) {
      this.perp.set(1, 0, 0);
    } else {
      this.perp.normalize();
    }

    this.updateRibbon(length, tickerData.elapsed);
    if (this.enhanced) this.updateArrows(length);
  }

  private updateRibbon(length: number, elapsed: number): void {
    const ampScale = THREE.MathUtils.clamp((length - MIN_LENGTH) / MIN_LENGTH, 0, 1);
    const amplitude = this.waveAmplitude * ampScale;
    const phase = elapsed * WAVE_SPEED;
    const positions = this.ribbonGeometry.attributes.position.array as Float32Array;
    const omega = WAVE_PERIODS * Math.PI * 2;

    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS;
      const theta = t * omega + phase;
      const offset = amplitude * Math.sin(theta);

      this.point.lerpVectors(this.posA, this.posB, t);
      this.point.addScaledVector(this.perp, offset);

      this.tangent.copy(this.dir).multiplyScalar(length);
      this.tangent.addScaledVector(this.perp, amplitude * omega * Math.cos(theta));
      this.normal.set(-this.tangent.z, 0, this.tangent.x);
      if (this.normal.lengthSq() < 1e-8) {
        this.normal.copy(this.perp);
      } else {
        this.normal.normalize();
      }

      const vi = i * 6;
      positions[vi] = this.point.x + this.normal.x * RIBBON_HALF_WIDTH;
      positions[vi + 1] = this.point.y;
      positions[vi + 2] = this.point.z + this.normal.z * RIBBON_HALF_WIDTH;
      positions[vi + 3] = this.point.x - this.normal.x * RIBBON_HALF_WIDTH;
      positions[vi + 4] = this.point.y;
      positions[vi + 5] = this.point.z - this.normal.z * RIBBON_HALF_WIDTH;
    }

    this.ribbonGeometry.attributes.position.needsUpdate = true;
    const sphere = this.ribbonGeometry.boundingSphere;
    if (sphere) {
      sphere.center.lerpVectors(this.posA, this.posB, 0.5);
      sphere.radius = length * 0.5 + amplitude + RIBBON_HALF_WIDTH;
    }
  }

  private updateArrows(length: number): void {
    if (!this.enhanced) {
      this.hideArrows();
      return;
    }

    const usableEnd = length - ARROW_END_MARGIN;
    let dist = ARROW_END_MARGIN + ARROW_SPACING * 0.5;
    let used = 0;
    while (used < this.arrows.length && dist < usableEnd) {
      const arrow = this.arrows[used];
      const distA = dist;
      const distB = length - dist;
      if (Math.abs(distA - distB) < ARROW_MID_GAP) {
        arrow.visible = false;
      } else {
        const t = dist / length;
        arrow.visible = true;
        arrow.position.lerpVectors(this.posA, this.posB, t);
        const towardA = distA < distB;
        const aimX = towardA ? -this.dir.x : this.dir.x;
        const aimZ = towardA ? -this.dir.z : this.dir.z;
        arrow.rotation.set(-Math.PI / 2, 0, Math.atan2(aimX, aimZ));
      }
      dist += ARROW_SPACING;
      used += 1;
    }
    for (let i = used; i < this.arrows.length; i++) {
      this.arrows[i].visible = false;
    }
  }

  private hideArrows(): void {
    for (const arrow of this.arrows) {
      arrow.visible = false;
    }
  }
}
