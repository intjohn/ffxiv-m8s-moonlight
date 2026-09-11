import * as THREE from 'three';
import { cameraContext } from '@/camera/cameraContext';
import { Object3dPool } from '@/utils/object3dPool';
import { AoeExplosion } from './aoeExplosion';
import type { EffectCarrier } from '@/types/effectCarrier';
import { disposeObject } from '@/utils/disposeObject';
import { EffectArea } from '@/types/effectArea';
import { canvasTicker } from '@/ticker/ticker';

const DEFAULT_POOL_SIZE = 4;

const GROUND_CIRCLE_SEGMENTS = 32;
const GROUND_CIRCLE_THICKNESS = 0.5;

const GROUND_CIRCLE_OPACITY_BASIS = 0.35;
const GROUND_CIRCLE_OPACITY_AMPLITUDE = 0.25;
const FLOW_MARK_OPACITY = 0.85;

const BLINK_RATE = 2 * Math.PI; // 1 pulse per second

function createFlowDiamond(material: THREE.MeshBasicMaterial): THREE.Mesh {
  const diamond = new THREE.Shape();
  diamond.moveTo(0.5, 0);
  diamond.lineTo(0, 0.75);
  diamond.lineTo(-0.5, 0);
  diamond.lineTo(0, -0.75);
  diamond.closePath();
  const geometry = new THREE.ShapeGeometry(diamond);
  return new THREE.Mesh(geometry, material);
}

function createGroundCircle(radius: number, material: THREE.MeshBasicMaterial): THREE.Mesh {
  const geometry = new THREE.RingGeometry(
    radius - GROUND_CIRCLE_THICKNESS,
    radius,
    GROUND_CIRCLE_SEGMENTS,
  );
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2; // turn the front side up
  return mesh;
}

type AoeEffects = {
  id: number;
  generation: number;
  diamond: THREE.Mesh | null;
  circle: THREE.Mesh;
  resolved: boolean;
  elapsed: number;
  prevElapsed: number;
  target: EffectCarrier | null;
  resolver: ((area?: EffectArea) => void) | null;
};

export type AssignedAoeProps = {
  radius: number;
  color: number;
  hasFlowMark?: boolean;
};

export class AssignedAoe extends Object3dPool<AoeEffects> {
  private radius: number;
  private color: number;
  private hasFlowMark: boolean;
  private explosionPool: AoeExplosion;
  private static id = 0;
  private groundCircleMaterial: THREE.MeshBasicMaterial | null = null;
  private flowMarkMaterial: THREE.MeshBasicMaterial | null = null;
  private cleanupAnimation: (() => void) | null = null;

  constructor(props: AssignedAoeProps) {
    super(DEFAULT_POOL_SIZE);
    this.radius = props.radius;
    this.color = props.color;
    this.hasFlowMark = props.hasFlowMark ?? false;
    this.initPool();
    this.explosionPool = new AoeExplosion({ radius: props.radius, color: props.color });
    this.cleanupAnimation = canvasTicker.add(({ elapsed }) =>
      this.updateGroundCircleMaterial(elapsed),
    );
  }

  public assignTo(
    target: EffectCarrier,
    resolver: ((area?: EffectArea) => void) | null = null,
  ): () => void {
    const effects = this.getFromPool();

    target.addGroundEffect(effects.circle);
    if (effects.diamond) {
      target.addHeadEffect(effects.diamond);
    }
    effects.target = target;
    effects.resolver = resolver;
    const { id, generation } = effects;

    return () => {
      const found = this.findActive(id, generation);
      if (!found || found.resolved) return;
      found.resolved = true;
    };
  }

  public update(delta: number) {
    super.update(delta);
    this.explosionPool.update(delta);
  }

  public updateRender(alpha: number) {
    super.updateRender(alpha);
    this.explosionPool.updateRender(alpha);
  }

  public destroy() {
    if (this.cleanupAnimation) {
      this.cleanupAnimation();
      this.cleanupAnimation = null;
    }
    super.destroy();
    this.explosionPool.destroy();
  }

  protected createObject(): AoeEffects {
    if (!this.groundCircleMaterial) {
      this.groundCircleMaterial = new THREE.MeshBasicMaterial({
        color: this.color,
        opacity: GROUND_CIRCLE_OPACITY_BASIS + GROUND_CIRCLE_OPACITY_AMPLITUDE,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      });
    }
    if (!this.flowMarkMaterial) {
      this.flowMarkMaterial = new THREE.MeshBasicMaterial({
        color: this.color,
        opacity: FLOW_MARK_OPACITY,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      });
    }
    return {
      id: AssignedAoe.id++,
      generation: 0,
      circle: createGroundCircle(this.radius, this.groundCircleMaterial),
      diamond: this.hasFlowMark ? createFlowDiamond(this.flowMarkMaterial) : null,
      resolved: false,
      elapsed: 0,
      prevElapsed: 0,
      target: null,
      resolver: null,
    };
  }

  protected updateObject(effects: AoeEffects, delta: number) {
    if (effects.resolved) {
      if (effects.target) {
        this.explosionPool.explodeAt(effects.target);
      }
      if (effects.resolver) {
        if (effects.target) {
          const targetPos = effects.target.getPosition();
          effects.resolver({
            isInArea: (pos: THREE.Vector3) => {
              return pos.distanceTo(targetPos) <= this.radius;
            },
          });
        } else {
          effects.resolver();
        }
      }
      this.resetEffects(effects);
      this.returnToPool(effects);
    } else {
      effects.prevElapsed = effects.elapsed;
      effects.elapsed += delta;
    }
  }

  protected updateObjectRender(effects: AoeEffects) {
    if (effects.diamond) {
      effects.diamond.rotation.y = cameraContext.horizontalAngle;
    }
  }

  protected disposeObject(effects: AoeEffects) {
    disposeObject(effects.circle);
    if (effects.diamond) {
      disposeObject(effects.diamond);
    }
  }

  private resetEffects(effects: AoeEffects) {
    effects.resolved = false;
    effects.elapsed = 0;
    effects.prevElapsed = 0;
    if (effects.target) {
      effects.target.removeGroundEffect(effects.circle);
      if (effects.diamond) {
        effects.target.removeHeadEffect(effects.diamond);
      }
    }
    effects.target = null;
    effects.resolver = null;
  }

  private updateGroundCircleMaterial(elapsed: number) {
    if (!this.groundCircleMaterial) return;
    this.groundCircleMaterial.opacity =
      GROUND_CIRCLE_OPACITY_BASIS +
      Math.cos(elapsed * BLINK_RATE) * GROUND_CIRCLE_OPACITY_AMPLITUDE;
  }
}
