import * as THREE from 'three';
import { GROUND_MARK_HEIGHT } from '@/constants';
import { canvasTicker, type TickerData } from '@/ticker/ticker';
import { EffectArea } from '@/types/effectArea';

const CIRCLE_SEGMENTS = 48;
const CIRCLE_OPACITY = 0.65;

const RING_HEIGHT = 0.16;
const RING_THICKNESS = 0.1;
const RING_HOVER = 0.25;
const RING_SEGMENTS = 64;
const RING_SPIN_SPEED = 0.5;
const RING_OPACITY = 0.85;

const TICK_COUNT = 12;
const TICK_TANGENTIAL = 0.08;
const TICK_RADIAL = 0.12;
const TICK_HEIGHT = 0.05;

const PILLAR_HEIGHT = 8.5;
const PILLAR_WIDTH_RATIO = 0.22;
const PILLAR_RISE_DURATION = 1.6;
const PILLAR_OPACITY = 0.55;

function createDrumRimGeometry(radius: number): THREE.LatheGeometry {
  const inner = radius - RING_THICKNESS / 2;
  const outer = radius + RING_THICKNESS / 2;
  const halfH = RING_HEIGHT / 2;
  const points = [
    new THREE.Vector2(inner, -halfH),
    new THREE.Vector2(outer, -halfH),
    new THREE.Vector2(outer, halfH),
    new THREE.Vector2(inner, halfH),
    new THREE.Vector2(inner, -halfH),
  ];
  return new THREE.LatheGeometry(points, RING_SEGMENTS);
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

function createMetalMaterial(color: number, opacity: number): THREE.Material {
  return new THREE.MeshPhysicalMaterial({
    color,
    opacity,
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
  return new THREE.LineBasicMaterial({
    color,
    opacity: 1,
    transparent: true,
    depthWrite: false,
  });
}

export class Tower implements EffectArea {
  readonly object: THREE.Group;
  private readonly radius: number;

  private readonly circleGeometry: THREE.CircleGeometry;
  private readonly rimGeometry: THREE.LatheGeometry;
  private readonly tickGeometry: THREE.BoxGeometry;
  private readonly pillarGeometry: THREE.BoxGeometry;
  private readonly pillarEdgesGeometry: THREE.EdgesGeometry;
  private readonly circleMaterial: THREE.MeshBasicMaterial;
  private readonly ringMaterial: THREE.MeshBasicMaterial;
  private readonly pillarMaterial: THREE.Material;
  private readonly pillarWireframeMaterial: THREE.Material;
  private readonly ringGroup: THREE.Group;
  private readonly pillar: THREE.Group;

  private pillarRiseElapsed = 0;
  private cleanupAnimation: (() => void) | null = null;
  private destroyed = false;

  constructor(circleColor: number, ringColor: number, pillarColor: number, radius: number) {
    this.radius = radius;
    this.object = new THREE.Group();
    this.object.position.y = GROUND_MARK_HEIGHT;

    this.circleGeometry = new THREE.CircleGeometry(radius, CIRCLE_SEGMENTS);
    this.rimGeometry = createDrumRimGeometry(radius);
    this.tickGeometry = new THREE.BoxGeometry(TICK_TANGENTIAL, TICK_HEIGHT, TICK_RADIAL);
    const pillarWidth = radius * PILLAR_WIDTH_RATIO;
    this.pillarGeometry = new THREE.BoxGeometry(pillarWidth, PILLAR_HEIGHT, pillarWidth);
    this.pillarEdgesGeometry = new THREE.EdgesGeometry(this.pillarGeometry);

    this.circleMaterial = createEffectMaterial(circleColor, CIRCLE_OPACITY);
    this.ringMaterial = createEffectMaterial(ringColor, RING_OPACITY);
    this.pillarMaterial = createMetalMaterial(pillarColor, PILLAR_OPACITY);
    this.pillarWireframeMaterial = createWireframeMaterial(pillarColor);

    const circle = new THREE.Mesh(this.circleGeometry, this.circleMaterial);
    circle.rotation.x = -Math.PI / 2;
    this.object.add(circle);

    this.ringGroup = new THREE.Group();
    this.ringGroup.position.y = RING_HOVER;
    this.ringGroup.add(new THREE.Mesh(this.rimGeometry, this.ringMaterial));

    const tickY = RING_HEIGHT / 2 + TICK_HEIGHT / 2;
    for (let i = 0; i < TICK_COUNT; i++) {
      const angle = (i / TICK_COUNT) * Math.PI * 2;
      const tick = new THREE.Mesh(this.tickGeometry, this.ringMaterial);
      tick.position.set(Math.sin(angle) * radius, tickY, Math.cos(angle) * radius);
      tick.rotation.y = angle;
      this.ringGroup.add(tick);
    }
    this.object.add(this.ringGroup);

    this.pillar = new THREE.Group();
    this.pillar.add(new THREE.Mesh(this.pillarGeometry, this.pillarMaterial));
    this.pillar.add(new THREE.LineSegments(this.pillarEdgesGeometry, this.pillarWireframeMaterial));
    this.resetPillar();
    this.object.add(this.pillar);
  }

  isInArea(position: THREE.Vector3): boolean {
    return this.object.position.distanceTo(position) <= this.radius;
  }

  setPosition(position: THREE.Vector3): void {
    this.object.position.set(position.x, GROUND_MARK_HEIGHT, position.z);
  }

  attach(parent: THREE.Object3D): void {
    if (this.destroyed) return;
    if (this.object.parent !== parent) {
      parent.add(this.object);
    }
    this.resetPillar();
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
    this.circleGeometry.dispose();
    this.rimGeometry.dispose();
    this.tickGeometry.dispose();
    this.pillarGeometry.dispose();
    this.circleMaterial.dispose();
    this.ringMaterial.dispose();
    this.pillarMaterial.dispose();
    this.pillarEdgesGeometry.dispose();
    this.pillarWireframeMaterial.dispose();
    this.object.clear();
  }

  private resetPillar(): void {
    this.pillarRiseElapsed = 0;
    this.pillar.position.y = -PILLAR_HEIGHT / 2;
  }

  private animation(tickerData: TickerData): void {
    this.ringGroup.rotation.y += RING_SPIN_SPEED * tickerData.delta;
    if (this.pillarRiseElapsed >= PILLAR_RISE_DURATION) return;

    this.pillarRiseElapsed += tickerData.delta;
    const t = Math.min(this.pillarRiseElapsed / PILLAR_RISE_DURATION, 1);
    const eased = THREE.MathUtils.smootherstep(t, 0, 1);
    this.pillar.position.y = THREE.MathUtils.lerp(-PILLAR_HEIGHT / 2, PILLAR_HEIGHT / 2, eased);
  }
}
