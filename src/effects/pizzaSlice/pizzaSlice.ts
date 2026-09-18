import * as THREE from 'three';
import { GROUND_MARK_HEIGHT } from '@/constants';
import { canvasTicker, type TickerData } from '@/ticker/ticker';
import type { EffectArea } from '@/types/effectArea';
import { TelegraphingBurst } from '@/types/telegraphingBurst';

const IDLE_OPACITY = 0.45;
const WAVE_OPACITY = 0.65;
const WAVE_WIDTH = 0.2;
const WAVE_COUNT = 5;
const WAVE_SPACING = 0.3;
/** Radial units per second (apex=0, rim=1). First wave crosses in 1 / WAVE_SPEED seconds. */
const WAVE_SPEED = 2;
const MAX_WAVES = 8;
const ARC_SEGMENTS_PER_TURN = 48;
const MIN_ARC_SEGMENTS = 8;
const WAVE_MESH_HEIGHT = 0.01;
const EDGE_MESH_HEIGHT = 0.015;
const EDGE_OPACITY = 1;
/** Draw under other ground marks. Group.renderOrder is not inherited by meshes. */
const TELEGRAPH_RENDER_ORDER = -1;

export type PizzaSliceWaveOptions = {
  waveCount?: number;
  waveSpeed?: number;
  waveSpacing?: number;
};

function createSliceGeometry(radius: number, angle: number): THREE.CircleGeometry {
  const segments = Math.max(
    MIN_ARC_SEGMENTS,
    Math.ceil((angle / (Math.PI * 2)) * ARC_SEGMENTS_PER_TURN),
  );
  const thetaStart = -Math.PI / 2 - angle / 2;
  return new THREE.CircleGeometry(radius, segments, thetaStart, angle);
}

function createRadialEdgeGeometry(radius: number, angle: number): THREE.BufferGeometry {
  const thetaStart = -Math.PI / 2 - angle / 2;
  const thetaEnd = thetaStart + angle;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0,
        0,
        0,
        radius * Math.cos(thetaStart),
        radius * Math.sin(thetaStart),
        0,
        0,
        0,
        0,
        radius * Math.cos(thetaEnd),
        radius * Math.sin(thetaEnd),
        0,
      ]),
      3,
    ),
  );
  return geometry;
}

function createFillMaterial(color: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    opacity: IDLE_OPACITY,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function createEdgeMaterial(color: number): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({
    color,
    opacity: EDGE_OPACITY,
    transparent: true,
    depthWrite: false,
  });
}

function createWaveMaterial(
  color: number,
  radius: number,
  waveCount: number,
  waveSpacing: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: WAVE_OPACITY },
      uWave: { value: -1 },
      uWaveWidth: { value: WAVE_WIDTH },
      uWaveCount: { value: waveCount },
      uWaveSpacing: { value: Math.max(waveSpacing, 0.0001) },
      uRadius: { value: radius },
    },
    vertexShader: `
      uniform float uRadius;
      varying float vRadial;

      void main() {
        vRadial = length(position.xy) / max(uRadius, 0.0001);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uWave;
      uniform float uWaveWidth;
      uniform float uWaveCount;
      uniform float uWaveSpacing;
      varying float vRadial;

      void main() {
        if (uWave < 0.0) {
          discard;
        }
        float distFromLead = uWave - vRadial;
        float trainEnd = (uWaveCount - 1.0) * uWaveSpacing + uWaveWidth;
        float inTrain = step(-uWaveWidth, distFromLead) * step(distFromLead, trainEnd);
        float wrapped = mod(distFromLead + uWaveSpacing * 0.5, uWaveSpacing) - uWaveSpacing * 0.5;
        float band = (1.0 - smoothstep(0.0, uWaveWidth, abs(wrapped))) * inTrain;
        if (band <= 0.001) {
          discard;
        }
        gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.75), uOpacity * band);
      }
    `,
  });
}

export class PizzaSlice implements EffectArea, TelegraphingBurst {
  readonly object: THREE.Group;

  private readonly radius: number;
  private readonly halfAngle: number;
  private readonly color1: THREE.Color;
  private readonly color2: THREE.Color;
  private readonly geometry: THREE.CircleGeometry;
  private readonly edgeGeometry: THREE.BufferGeometry;
  private readonly fillMaterial: THREE.MeshBasicMaterial;
  private readonly edgeMaterial: THREE.LineBasicMaterial;
  private readonly waveMaterial: THREE.ShaderMaterial;
  private readonly localPoint = new THREE.Vector3();
  private readonly waveCount: number;
  private readonly waveSpeed: number;
  private readonly waveSpacing: number;

  private burstElapsed = 0;
  private bursting = false;
  private cleanupAnimation: (() => void) | null = null;
  private destroyed = false;

  constructor(
    radius: number,
    angle: number,
    color1: number,
    color2: number,
    options: PizzaSliceWaveOptions = {},
  ) {
    this.radius = radius;
    this.halfAngle = angle / 2;
    this.color1 = new THREE.Color(color1);
    this.color2 = new THREE.Color(color2);
    this.waveCount = THREE.MathUtils.clamp(options.waveCount ?? WAVE_COUNT, 1, MAX_WAVES);
    this.waveSpeed = Math.max(options.waveSpeed ?? WAVE_SPEED, 0.001);
    this.waveSpacing = Math.max(options.waveSpacing ?? WAVE_SPACING, 0);

    this.object = new THREE.Group();
    this.object.position.y = GROUND_MARK_HEIGHT;

    this.geometry = createSliceGeometry(radius, angle);
    this.edgeGeometry = createRadialEdgeGeometry(radius, angle);
    this.fillMaterial = createFillMaterial(color1);
    this.edgeMaterial = createEdgeMaterial(color1);
    this.waveMaterial = createWaveMaterial(color2, radius, this.waveCount, this.waveSpacing);

    const fill = new THREE.Mesh(this.geometry, this.fillMaterial);
    fill.rotation.x = -Math.PI / 2;
    fill.renderOrder = TELEGRAPH_RENDER_ORDER;
    this.object.add(fill);

    const wave = new THREE.Mesh(this.geometry, this.waveMaterial);
    wave.rotation.x = -Math.PI / 2;
    wave.position.y = WAVE_MESH_HEIGHT;
    wave.renderOrder = TELEGRAPH_RENDER_ORDER;
    this.object.add(wave);

    const edges = new THREE.LineSegments(this.edgeGeometry, this.edgeMaterial);
    edges.rotation.x = -Math.PI / 2;
    edges.position.y = EDGE_MESH_HEIGHT;
    edges.renderOrder = TELEGRAPH_RENDER_ORDER;
    this.object.add(edges);
  }

  setPosition(position: THREE.Vector3): void {
    this.object.position.set(position.x, GROUND_MARK_HEIGHT, position.z);
  }

  rotateTo(angle: number): void {
    this.object.rotation.y = angle;
  }

  show(): void {
    this.object.visible = true;
  }

  hide(): void {
    this.object.visible = false;
  }

  burst(): void {
    if (this.destroyed) return;
    this.object.visible = true;
    this.fillMaterial.color.copy(this.color2);
    this.edgeMaterial.color.copy(this.color2);
    this.waveMaterial.uniforms.uWave.value = 0;
    this.burstElapsed = 0;
    this.bursting = true;
    if (!this.cleanupAnimation) {
      this.cleanupAnimation = canvasTicker.add(data => this.animation(data));
    }
  }

  isInArea(position: THREE.Vector3): boolean {
    this.object.updateWorldMatrix(true, false);
    this.localPoint.copy(position);
    this.object.worldToLocal(this.localPoint);
    const dist = Math.hypot(this.localPoint.x, this.localPoint.z);
    if (dist > this.radius) return false;
    if (dist < 1e-8) return true;
    return Math.abs(Math.atan2(this.localPoint.x, this.localPoint.z)) <= this.halfAngle;
  }

  attach(parent: THREE.Object3D): void {
    if (this.destroyed) return;
    if (this.object.parent !== parent) {
      parent.add(this.object);
    }
  }

  detach(): void {
    this.object.parent?.remove(this.object);
    this.stopAnimation();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.detach();
    this.geometry.dispose();
    this.edgeGeometry.dispose();
    this.fillMaterial.dispose();
    this.edgeMaterial.dispose();
    this.waveMaterial.dispose();
    this.object.clear();
  }

  private stopAnimation(): void {
    if (this.cleanupAnimation) {
      this.cleanupAnimation();
      this.cleanupAnimation = null;
    }
    this.bursting = false;
  }

  private animation(tickerData: TickerData): void {
    if (!this.bursting) return;
    this.burstElapsed += tickerData.delta;
    const lead = this.burstElapsed * this.waveSpeed;
    this.waveMaterial.uniforms.uWave.value = lead;
    const lastWaveRim = 1 + (this.waveCount - 1) * this.waveSpacing + WAVE_WIDTH;
    if (lead >= lastWaveRim) {
      this.object.visible = false;
      this.fillMaterial.color.copy(this.color1);
      this.edgeMaterial.color.copy(this.color1);
      this.waveMaterial.uniforms.uWave.value = -1;
      this.stopAnimation();
    }
  }
}
