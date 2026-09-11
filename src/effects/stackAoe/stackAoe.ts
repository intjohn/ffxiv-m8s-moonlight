import * as THREE from 'three';
import { Object3dPool } from '@/utils/object3dPool';
import { EffectCarrier } from '@/types/effectCarrier';
import { EffectArea } from '@/types/effectArea';
import { cameraContext } from '@/camera/cameraContext';
import { disposeObject } from '@/utils/disposeObject';
import { StackAoeExplosion } from './stackAoeExplosion';
import { TickerData } from '@/ticker/ticker';
import { canvasTicker } from '@/ticker/ticker';

const DEFAULT_POOL_SIZE = 1;

const RING_WIDTH = 0.45;
const RING_SEGMENTS = 32;

const RING_OPACITY_BASIS = 0.45;
const RING_OPACITY_AMPLITUDE = 0.15;

const ARROW_1_OPACITY_BASIS = 0.6;
const ARROW_1_OPACITY_AMPLITUDE = 0.15;
const ARROW_2_OPACITY_BASIS = 0.5;
const ARROW_2_OPACITY_AMPLITUDE = 0.1;
const ARROW_3_OPACITY_BASIS = 0.4;
const ARROW_3_OPACITY_AMPLITUDE = 0.05;

function createRing(radius: number, material: THREE.MeshBasicMaterial): THREE.Mesh {
  const width = Math.min(radius / 2, RING_WIDTH);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius - width, radius, RING_SEGMENTS),
    material,
  );
  ring.rotation.x = -Math.PI / 2;
  return ring;
}

function createArrow(height: number, width: number, material: THREE.MeshBasicMaterial): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, -height);
  shape.lineTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, -height);
  return new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
}

function createArrowWithTails(
  radius: number,
  material1: THREE.MeshBasicMaterial,
  material2: THREE.MeshBasicMaterial,
  material3: THREE.MeshBasicMaterial,
  meshes: THREE.Mesh[],
): THREE.Group {
  const group = new THREE.Group();
  const height = radius / 4.5;
  const width = height * 2;
  let scale = 1;
  let offset = 0;
  for (const material of [material1, material2, material3]) {
    const arrow = createArrow(height, width, material);
    arrow.scale.set(scale, scale, scale);
    arrow.position.y = offset;
    group.add(arrow);
    meshes.push(arrow);
    scale *= 0.85;
    offset += scale * height * 0.7;
  }
  return group;
}

function createGroundMark(
  radius: number,
  circleMaterial: THREE.MeshBasicMaterial,
  arrowMaterial1: THREE.MeshBasicMaterial,
  arrowMaterial2: THREE.MeshBasicMaterial,
  arrowMaterial3: THREE.MeshBasicMaterial,
  meshes: THREE.Mesh[],
): THREE.Group {
  const group = new THREE.Group();
  const ring = createRing(radius, circleMaterial);
  group.add(ring);
  meshes.push(ring);
  for (let angle = Math.PI / 4; angle < Math.PI * 2; angle += Math.PI / 2) {
    const arrowSet = createArrowWithTails(
      radius,
      arrowMaterial1,
      arrowMaterial2,
      arrowMaterial3,
      meshes,
    );
    arrowSet.rotation.x = -Math.PI / 2; // turn the front side up
    arrowSet.position.set(radius * Math.sin(angle), 0, radius * Math.cos(angle));
    arrowSet.rotation.z = angle + Math.PI;
    group.add(arrowSet);
  }
  return group;
}

function createFlowMark(
  radius: number,
  arrowMaterial1: THREE.MeshBasicMaterial,
  arrowMaterial2: THREE.MeshBasicMaterial,
  arrowMaterial3: THREE.MeshBasicMaterial,
  meshes: THREE.Mesh[],
): THREE.Group {
  return createArrowWithTails(radius, arrowMaterial1, arrowMaterial2, arrowMaterial3, meshes);
}

type StackAoeEffects = {
  id: number;
  generation: number;
  groundMark: THREE.Group;
  flowMark: THREE.Group;
  resolved: boolean;
  elapsed: number;
  prevElapsed: number;
  target: EffectCarrier | null;
  resolver: ((area?: EffectArea) => void) | null;
  animatedMeshes: THREE.Mesh[];
  materials: THREE.MeshBasicMaterial[];
  baseOpacities: number[];
  baseScales: THREE.Vector3[];
};

export interface StackAoeProps {
  radius: number;
  circleColor: number;
  arrowColor1: number;
  arrowColor2: number;
  arrowColor3: number;
}

export class StackAoe extends Object3dPool<StackAoeEffects> {
  private radius: number;
  private circleColor: number;
  private arrowColor1: number;
  private arrowColor2: number;
  private arrowColor3: number;
  private explosionPool: StackAoeExplosion;
  private static id = 0;
  private groundCircleMaterial: THREE.MeshBasicMaterial | null = null;
  private arrow1Material: THREE.MeshBasicMaterial | null = null;
  private arrow2Material: THREE.MeshBasicMaterial | null = null;
  private arrow3Material: THREE.MeshBasicMaterial | null = null;
  private cleanupAnimation: (() => void) | null = null;

  constructor(props: StackAoeProps) {
    super(DEFAULT_POOL_SIZE);
    this.radius = props.radius;
    this.circleColor = props.circleColor;
    this.arrowColor1 = props.arrowColor1;
    this.arrowColor2 = props.arrowColor2;
    this.arrowColor3 = props.arrowColor3;
    this.initPool();
    this.explosionPool = new StackAoeExplosion({
      radius: props.radius,
      coreColor: props.circleColor,
      smallWaveColor: props.arrowColor2,
      largeWaveColor: props.arrowColor3,
    });
    this.cleanupAnimation = canvasTicker.add(data => this.animation(data));
  }

  public assignTo(target: EffectCarrier, resolver?: (area?: EffectArea) => void): () => void {
    const effects = this.getFromPool();
    effects.target = target;
    effects.resolver = resolver ?? null;
    effects.resolved = false;
    effects.elapsed = 0;
    effects.prevElapsed = 0;
    const generation = effects.generation;
    target.addGroundEffect(effects.groundMark);
    target.addHeadEffect(effects.flowMark);
    return () => {
      if (!this.isActive(effects) || effects.generation !== generation || effects.resolved) return;
      effects.resolved = true;
    };
  }

  public update(delta: number): void {
    super.update(delta);
    this.explosionPool.update(delta);
  }

  public updateRender(alpha: number): void {
    super.updateRender(alpha);
    this.explosionPool.updateRender(alpha);
  }

  public destroy(): void {
    this.groundCircleMaterial?.dispose();
    this.arrow1Material?.dispose();
    this.arrow2Material?.dispose();
    this.arrow3Material?.dispose();
    if (this.cleanupAnimation) {
      this.cleanupAnimation();
      this.cleanupAnimation = null;
    }
    this.explosionPool.destroy();
    super.destroy();
  }

  protected createObject(): StackAoeEffects {
    if (!this.groundCircleMaterial) {
      this.groundCircleMaterial = new THREE.MeshBasicMaterial({
        color: this.circleColor,
        opacity: 0,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    }
    if (!this.arrow1Material) {
      this.arrow1Material = new THREE.MeshBasicMaterial({
        color: this.arrowColor1,
        opacity: 0,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    }
    if (!this.arrow2Material) {
      this.arrow2Material = new THREE.MeshBasicMaterial({
        color: this.arrowColor2,
        opacity: 0,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    }
    if (!this.arrow3Material) {
      this.arrow3Material = new THREE.MeshBasicMaterial({
        color: this.arrowColor3,
        opacity: 0,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    }
    const meshes: THREE.Mesh[] = [];
    return {
      id: StackAoe.id++,
      generation: 0,
      groundMark: createGroundMark(
        this.radius,
        this.groundCircleMaterial,
        this.arrow1Material,
        this.arrow2Material,
        this.arrow3Material,
        meshes,
      ),
      flowMark: createFlowMark(
        this.radius,
        this.arrow1Material,
        this.arrow2Material,
        this.arrow3Material,
        meshes,
      ),
      resolved: false,
      elapsed: 0,
      prevElapsed: 0,
      target: null,
      resolver: null,
      animatedMeshes: meshes,
      materials: meshes.map(m => m.material as THREE.MeshBasicMaterial),
      baseOpacities: meshes.map(m => (m.material as THREE.MeshBasicMaterial).opacity),
      baseScales: meshes.map(m => m.scale.clone()),
    };
  }

  protected updateObject(effects: StackAoeEffects, delta: number) {
    if (effects.resolved) {
      if (effects.target) {
        this.explosionPool.explodeOn(effects.target);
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
      return;
    }
    effects.prevElapsed = effects.elapsed;
    effects.elapsed += delta;
  }

  protected updateObjectRender() {}

  protected disposeObject(effects: StackAoeEffects): void {
    effects.animatedMeshes = [];
    effects.materials = [];
    effects.baseOpacities = [];
    effects.baseScales = [];
    disposeObject(effects.groundMark);
    disposeObject(effects.flowMark);
  }

  private resetEffects(effects: StackAoeEffects): void {
    effects.resolved = false;
    effects.elapsed = 0;
    effects.prevElapsed = 0;
    if (effects.target) {
      effects.target.removeGroundEffect(effects.groundMark);
      effects.target.removeHeadEffect(effects.flowMark);
      effects.target = null;
    }
    effects.resolver = null;
  }

  private animation(tickerData: TickerData): void {
    if (this.groundCircleMaterial) {
      this.groundCircleMaterial.opacity =
        RING_OPACITY_BASIS + Math.cos(tickerData.elapsed * Math.PI * 2) * RING_OPACITY_AMPLITUDE;
    }
    if (this.arrow1Material) {
      this.arrow1Material.opacity =
        ARROW_1_OPACITY_BASIS +
        Math.cos(tickerData.elapsed * Math.PI * 2) * ARROW_1_OPACITY_AMPLITUDE;
    }
    if (this.arrow2Material) {
      this.arrow2Material.opacity =
        ARROW_2_OPACITY_BASIS +
        Math.cos(tickerData.elapsed * Math.PI * 2) * ARROW_2_OPACITY_AMPLITUDE;
    }
    if (this.arrow3Material) {
      this.arrow3Material.opacity =
        ARROW_3_OPACITY_BASIS +
        Math.cos(tickerData.elapsed * Math.PI * 2) * ARROW_3_OPACITY_AMPLITUDE;
    }
    this.iterateActive(effects => {
      const pulse = 0.5 + 0.5 * Math.cos(tickerData.elapsed * Math.PI * 2);
      const scalePulse = 0.92 + 0.16 * pulse;
      for (let i = 0; i < effects.animatedMeshes.length; i++) {
        const mesh = effects.animatedMeshes[i];
        mesh.scale.set(
          effects.baseScales[i].x * scalePulse,
          effects.baseScales[i].y * scalePulse,
          effects.baseScales[i].z * scalePulse,
        );
      }
      effects.groundMark.rotation.y = cameraContext.horizontalAngle;
      effects.flowMark.rotation.y = cameraContext.horizontalAngle;
    });
  }
}
