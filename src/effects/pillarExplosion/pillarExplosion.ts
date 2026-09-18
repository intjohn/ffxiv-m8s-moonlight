import * as THREE from 'three';
import { materialManager } from '@/utils/materialManager';
import { GROUND_MARK_HEIGHT } from '@/constants';
import { canvasTicker, type TickerData } from '@/ticker/ticker';

const CIRCLE_SEGMENTS = 32;
const RING_WIDTH = 0.15;
const EXPLOSION_DURATION = 0.45;

// normalized speed
const CORE_SCALE_SPEED = 0.7;
const SMALL_WAVE_SCALE_SPEED = 3;
const LARGE_WAVE_SCALE_SPEED = 4.5;
const PILLAR_SCALE_SPEED_XZ = 1.6;
const PILLAR_SCALE_SPEED_Y = 3.8;

const CORE_OPACITY = 0.85;
const SMALL_WAVE_OPACITY = 0.75;
const LARGE_WAVE_OPACITY = 0.55;
const PILLAR_OPACITY = 0.55;

const CORE_RATIO = 0.3;
const WAVE_RATIO = 0.25;
const PILLAR_RATIO = 0.14;
const PILLAR_HEIGHT_RATIO = 0.16;

export class PillarExplosion {
  private readonly object: THREE.Group;
  private readonly coreRadius: number;
  private readonly waveRadius: number;
  private readonly pillarRadius: number;
  private readonly pillarHeight: number;
  private destroyed = false;
  private cleanupAnimation: (() => void) | null = null;
  private elapsed = 0;
  private opacityMultiplier = 1;

  private readonly circleGeometry: THREE.CircleGeometry;
  private readonly ringGeometry: THREE.RingGeometry;
  private readonly pillarGeometry: THREE.CylinderGeometry;
  private readonly coreMaterial: THREE.Material;
  private readonly core: THREE.Mesh;
  private readonly smallWaveMaterial: THREE.Material;
  private readonly smallWave: THREE.Mesh;
  private readonly largeWaveMaterial: THREE.Material;
  private readonly largeWave: THREE.Mesh;
  private readonly pillarMaterial: THREE.Material;
  private readonly pillar: THREE.Mesh;

  constructor(radius: number, coreColor: number, smallWaveColor: number, largeWaveColor: number) {
    this.coreRadius = radius * CORE_RATIO;
    this.waveRadius = radius * WAVE_RATIO;
    this.pillarRadius = radius * PILLAR_RATIO;
    this.pillarHeight = radius * PILLAR_HEIGHT_RATIO;
    this.object = new THREE.Group();

    this.circleGeometry = new THREE.CircleGeometry(1, CIRCLE_SEGMENTS);
    this.coreMaterial = materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
      color: coreColor,
      opacity: CORE_OPACITY,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.core = new THREE.Mesh(this.circleGeometry, this.coreMaterial);
    this.core.rotation.x = -Math.PI / 2; // turn the front side up
    this.core.scale.multiplyScalar(this.coreRadius);
    this.core.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = CORE_OPACITY * this.opacityMultiplier;
    };
    this.object.add(this.core);

    this.ringGeometry = new THREE.RingGeometry(1, 1 - RING_WIDTH, CIRCLE_SEGMENTS);
    this.smallWaveMaterial = materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
      color: smallWaveColor,
      opacity: SMALL_WAVE_OPACITY,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.smallWave = new THREE.Mesh(this.ringGeometry, this.smallWaveMaterial);
    this.smallWave.rotation.x = -Math.PI / 2; // turn the front side up
    this.smallWave.scale.multiplyScalar(this.waveRadius);
    this.smallWave.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = SMALL_WAVE_OPACITY * this.opacityMultiplier;
    };
    this.object.add(this.smallWave);

    this.largeWaveMaterial = materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
      color: largeWaveColor,
      opacity: LARGE_WAVE_OPACITY,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.largeWave = new THREE.Mesh(this.ringGeometry, this.largeWaveMaterial);
    this.largeWave.rotation.x = -Math.PI / 2; // turn the front side up
    this.largeWave.scale.multiplyScalar(this.waveRadius);
    this.largeWave.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = LARGE_WAVE_OPACITY * this.opacityMultiplier;
    };
    this.object.add(this.largeWave);

    this.pillarGeometry = new THREE.CylinderGeometry(1, 1, 1, CIRCLE_SEGMENTS);
    this.pillarGeometry.translate(0, 0.5, 0);
    this.pillarMaterial = materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
      color: coreColor,
      opacity: PILLAR_OPACITY,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.pillar = new THREE.Mesh(this.pillarGeometry, this.pillarMaterial);
    this.pillar.scale.set(this.pillarRadius, this.pillarHeight, this.pillarRadius);
    this.pillar.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = PILLAR_OPACITY * this.opacityMultiplier;
    };
    this.object.add(this.pillar);
  }

  setPosition(position: THREE.Vector3): void {
    this.object.position.set(position.x, GROUND_MARK_HEIGHT, position.z);
  }

  attach(parent: THREE.Object3D): void {
    if (this.destroyed) return;
    if (this.object.parent !== parent) {
      parent.add(this.object);
    }
    this.reset();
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
    this.ringGeometry.dispose();
    this.pillarGeometry.dispose();
    this.object.clear();
  }

  private reset(): void {
    this.elapsed = 0;
    this.opacityMultiplier = 1;
    this.core.scale.setScalar(this.coreRadius);
    this.smallWave.scale.setScalar(this.waveRadius);
    this.largeWave.scale.setScalar(this.waveRadius);
    this.pillar.scale.set(this.pillarRadius, this.pillarHeight, this.pillarRadius);
  }

  private animation(tickerData: TickerData): void {
    if (this.elapsed >= EXPLOSION_DURATION) {
      this.detach();
      return;
    }
    this.elapsed += tickerData.delta;
    this.opacityMultiplier = Math.max(0, 1 - this.elapsed / EXPLOSION_DURATION);
    const easeOut = 1 - Math.pow(this.opacityMultiplier, 2);
    this.core.scale.setScalar(this.coreRadius * (1 + CORE_SCALE_SPEED * easeOut));
    this.smallWave.scale.setScalar(this.waveRadius * (1 + SMALL_WAVE_SCALE_SPEED * easeOut));
    this.largeWave.scale.setScalar(this.waveRadius * (1 + LARGE_WAVE_SCALE_SPEED * easeOut));
    this.pillar.scale.set(
      this.pillarRadius * (1 + PILLAR_SCALE_SPEED_XZ * easeOut),
      this.pillarHeight * (1 + PILLAR_SCALE_SPEED_Y * easeOut),
      this.pillarRadius * (1 + PILLAR_SCALE_SPEED_XZ * easeOut),
    );
  }
}
