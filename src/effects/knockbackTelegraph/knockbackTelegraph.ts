import * as THREE from 'three';
import { GROUND_MARK_HEIGHT } from '@/constants';
import { canvasTicker, type TickerData } from '@/ticker/ticker';

const RAY_COUNT = 12;
const INNER_RADIUS_RATIO = 0.18;

const CHEVRON_WIDTH_RATIO = 2.5;
const CHEVRON_NOTCH_RATIO = 0.66;
const CHEVRON_PADDING_RATIO = 0.1;

const COLOR = 0xd4c48a;
const OPACITY_BASIS = 0.05;
const OPACITY_AMPLITUDE = 0.55;
const WAVE_PERIOD = 1.2;

function createChevronGeometry(height: number, width: number): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -height);
  shape.lineTo(-width / 2, -height * (1 - CHEVRON_NOTCH_RATIO));
  shape.lineTo(-width * 0.45, 0);
  shape.lineTo(0, -height * CHEVRON_NOTCH_RATIO);
  shape.lineTo(width * 0.45, 0);
  shape.lineTo(width / 2, -height * (1 - CHEVRON_NOTCH_RATIO));
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function createRingMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: COLOR,
    opacity: OPACITY_BASIS,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export class KnockbackTelegraph {
  readonly object: THREE.Group;

  private readonly geometry: THREE.ShapeGeometry;
  private readonly ringMaterials: THREE.MeshBasicMaterial[] = [];
  private cleanupAnimation: (() => void) | null = null;
  private destroyed = false;

  constructor(radius: number) {
    this.object = new THREE.Group();

    this.geometry = createChevronGeometry(1, CHEVRON_WIDTH_RATIO);

    const innerRadius = radius * INNER_RADIUS_RATIO;
    let totalRadius = innerRadius;
    for (let ring = 0; totalRadius < radius; ring++) {
      const chevronHeight =
        ((totalRadius * Math.PI * 2) / RAY_COUNT / CHEVRON_WIDTH_RATIO) *
        (1 - CHEVRON_PADDING_RATIO);
      totalRadius += chevronHeight;
      const r = totalRadius;
      const size = chevronHeight;
      const material = createRingMaterial();
      this.ringMaterials.push(material);

      for (let ray = 0; ray < RAY_COUNT; ray++) {
        const angle = (ray * Math.PI * 2) / RAY_COUNT;
        const mesh = new THREE.Mesh(this.geometry, material);
        mesh.scale.setScalar(size);
        const radialPos = r - size;
        mesh.position.set(Math.sin(angle) * radialPos, 0, Math.cos(angle) * radialPos);
        mesh.rotation.x = -Math.PI / 2; // turn the front side up
        mesh.rotation.z = angle;
        this.object.add(mesh);
      }
    }
  }

  attach(parent: THREE.Object3D, position: THREE.Vector3): void {
    if (this.destroyed) return;
    if (this.object.parent !== parent) {
      parent.add(this.object);
      this.object.position.set(position.x, GROUND_MARK_HEIGHT, position.z);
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
    for (const material of this.ringMaterials) {
      material.dispose();
    }
    this.ringMaterials.length = 0;
    this.object.clear();
  }

  private animation(tickerData: TickerData): void {
    const wave = tickerData.elapsed / WAVE_PERIOD;
    const ringSpan = Math.max(this.ringMaterials.length - 1, 1);
    for (let ring = 0; ring < this.ringMaterials.length; ring++) {
      const radialT = ring / ringSpan;
      this.ringMaterials[ring].opacity =
        OPACITY_BASIS + OPACITY_AMPLITUDE * 0.5 * (1 + Math.cos(Math.PI * 2 * (radialT - wave)));
    }
  }
}
