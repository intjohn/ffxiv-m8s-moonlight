import * as THREE from 'three';
import { Object3dPool } from '@/utils/object3dPool';
import { disposeObject } from '@/utils/disposeObject';
import { EffectCarrier } from '@/types/effectCarrier';
import { materialManager } from '@/utils/materialManager';
import { canvasTicker } from '@/ticker/ticker';
import { TickerData } from '@/ticker/ticker';

const DEFAULT_POOL_SIZE = 1;

const EXPLOSION_DURATION = 0.45;

const CORE_OPACITY = 0.85;
const CORE_SEGMENTS = 32;
const CORE_SCALE = 0.3;
const CORE_SCALE_SPEED = 0.7;
const CORE_Y = 0.04;

const WAVE_SEGMENTS = 32;
const WAVE_HOLLOW_RATIO = 0.85;
const WAVE_SCALE = 0.25;

const SMALL_WAVE_OPACITY = 0.9;
const SMALL_WAVE_SCALE_SPEED = 1.15;
const SMALL_WAVE_Y = 0.06;

const LARGE_WAVE_OPACITY = 0.7;
const LARGE_WAVE_SCALE_SPEED = 1.3;
const LARGE_WAVE_Y = 0.08;

const PILLAR_SEGMENTS = 32;
const PILLAR_OPACITY = 0.55;
const PILLAR_RATIO = 0.14;
const PILLAR_HEIGHT_RATIO = 0.16;
const PILLAR_SCALE_Y = 0.2;
const PILLAR_SCALE_SPEED_XZ = 1.6;
const PILLAR_SCALE_SPEED_Y = 3.8;
const PILLAR_FLOW_SPEED = 1.4;

function createCoreCircle(radius: number, color: number): THREE.Mesh {
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(radius, CORE_SEGMENTS),
    materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
      color,
      opacity: CORE_OPACITY,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  core.rotation.x = -Math.PI / 2; // turn the front side up
  core.position.y = CORE_Y;
  core.scale.setScalar(CORE_SCALE);
  return core;
}

function createSmallWave(radius: number, color: number): THREE.Mesh {
  const wave = new THREE.Mesh(
    new THREE.RingGeometry(radius * WAVE_HOLLOW_RATIO, radius, WAVE_SEGMENTS),
    materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
      color,
      opacity: SMALL_WAVE_OPACITY,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  wave.rotation.x = -Math.PI / 2; // turn the front side up
  wave.scale.setScalar(WAVE_SCALE);
  wave.position.y = SMALL_WAVE_Y;
  return wave;
}

function createLargeWave(radius: number, color: number): THREE.Mesh {
  const wave = new THREE.Mesh(
    new THREE.RingGeometry(radius * WAVE_HOLLOW_RATIO, radius, WAVE_SEGMENTS),
    materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
      color,
      opacity: LARGE_WAVE_OPACITY,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  wave.rotation.x = -Math.PI / 2; // turn the front side up
  wave.scale.setScalar(WAVE_SCALE);
  wave.position.y = LARGE_WAVE_Y;
  return wave;
}

function createPillar(radius: number, color: number): THREE.Mesh {
  const height = radius * PILLAR_HEIGHT_RATIO;
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(
      radius * PILLAR_RATIO,
      radius * PILLAR_RATIO,
      height,
      PILLAR_SEGMENTS,
    ),
    materialManager.getSharedMaterial(THREE.MeshBasicMaterial, {
      color,
      opacity: PILLAR_OPACITY,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  pillar.position.y = height / 2;
  pillar.scale.set(1, PILLAR_SCALE_Y, 1);
  return pillar;
}

export interface StackAoeExplosionProps {
  radius: number;
  coreColor: number;
  smallWaveColor: number;
  largeWaveColor: number;
}

type StackAoeExplosionEffects = {
  id: number;
  generation: number;
  group: THREE.Group;
  core: THREE.Mesh;
  smallWave: THREE.Mesh;
  largeWave: THREE.Mesh;
  pillar: THREE.Mesh;
  elapsed: number;
  t: number;
  target: EffectCarrier | null;
};

export class StackAoeExplosion extends Object3dPool<StackAoeExplosionEffects> {
  private static id = 0;
  private radius: number;
  private coreColor: number;
  private smallWaveColor: number;
  private largeWaveColor: number;
  private cleanupAnimation: (() => void) | null = null;

  constructor(props: StackAoeExplosionProps) {
    super(DEFAULT_POOL_SIZE);
    this.radius = props.radius;
    this.coreColor = props.coreColor;
    this.smallWaveColor = props.smallWaveColor;
    this.largeWaveColor = props.largeWaveColor;
    this.initPool();
    this.cleanupAnimation = canvasTicker.add(data => this.animation(data));
  }

  public explodeOn(target: EffectCarrier): void {
    const effects = this.getFromPool();
    effects.target = target;
    target.addGroundEffect(effects.group);
  }

  public destroy(): void {
    if (this.cleanupAnimation) {
      this.cleanupAnimation();
      this.cleanupAnimation = null;
    }
    super.destroy();
  }

  protected createObject(): StackAoeExplosionEffects {
    const group = new THREE.Group();
    const core = createCoreCircle(this.radius, this.coreColor);
    group.add(core);

    const smallWave = createSmallWave(this.radius, this.smallWaveColor);
    group.add(smallWave);

    const largeWave = createLargeWave(this.radius, this.largeWaveColor);
    group.add(largeWave);

    const pillar = createPillar(this.radius, this.coreColor);
    group.add(pillar);

    const effects = {
      id: StackAoeExplosion.id++,
      generation: 0,
      group,
      core,
      smallWave,
      largeWave,
      pillar,
      elapsed: 0,
      t: 0,
      target: null,
    };

    core.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = CORE_OPACITY * (1 - effects.t);
    };

    smallWave.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = SMALL_WAVE_OPACITY * (1 - effects.t);
    };

    largeWave.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = LARGE_WAVE_OPACITY * (1 - effects.t);
    };

    pillar.onBeforeRender = (
      _renderer,
      _scene,
      _camera,
      _geometry,
      material: THREE.MeshBasicMaterial,
    ) => {
      material.opacity = PILLAR_OPACITY * (1 - effects.t);
    };

    return effects;
  }

  protected updateObject() {}

  protected updateObjectRender() {}

  protected disposeObject(object: StackAoeExplosionEffects) {
    disposeObject(object.group, false);
  }

  private resetEffects(effects: StackAoeExplosionEffects) {
    effects.elapsed = 0;
    effects.t = 0;
    if (effects.target) {
      effects.target.removeGroundEffect(effects.group);
      effects.target = null;
    }
  }

  private animation(tickerData: TickerData): void {
    this.iterateActive(effects => {
      if (effects.elapsed >= EXPLOSION_DURATION) {
        this.resetEffects(effects);
        this.returnToPool(effects);
        return;
      }
      effects.elapsed += tickerData.delta;
      effects.t = Math.min(effects.elapsed / EXPLOSION_DURATION, 1);
      const easeOut = 1 - (1 - effects.t) * (1 - effects.t);
      const coreScale = CORE_SCALE + CORE_SCALE_SPEED * easeOut;
      effects.core.scale.setScalar(coreScale);
      effects.smallWave.scale.setScalar(WAVE_SCALE + SMALL_WAVE_SCALE_SPEED * easeOut);
      effects.largeWave.scale.setScalar(WAVE_SCALE + LARGE_WAVE_SCALE_SPEED * easeOut);
      effects.pillar.scale.set(
        1 + easeOut * PILLAR_SCALE_SPEED_XZ,
        PILLAR_SCALE_Y + easeOut * PILLAR_SCALE_SPEED_Y,
        1 + easeOut * PILLAR_SCALE_SPEED_XZ,
      );
      effects.pillar.position.y =
        (this.radius * PILLAR_HEIGHT_RATIO) / 2 + easeOut * PILLAR_FLOW_SPEED;
    });
  }
}
