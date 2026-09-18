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
/** Length units per second (anchor=0, far edge=1). First wave crosses in 1 / WAVE_SPEED seconds. */
const WAVE_SPEED = 2;
const MAX_WAVES = 8;
const WAVE_MESH_HEIGHT = 0.01;
const EDGE_MESH_HEIGHT = 0.015;
const EDGE_OPACITY = 1;
/** Draw under other ground marks. Group.renderOrder is not inherited by meshes. */
const TELEGRAPH_RENDER_ORDER = -1;

export type RectAoeWaveOptions = {
  waveCount?: number;
  waveSpeed?: number;
  waveSpacing?: number;
};

function createRectGeometry(length: number, width: number): THREE.PlaneGeometry {
  const geometry = new THREE.PlaneGeometry(width, length);
  geometry.translate(0, -length / 2, 0);
  return geometry;
}

function createRectEdgeGeometry(length: number, width: number): THREE.BufferGeometry {
  const halfWidth = width / 2;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        -halfWidth,
        0,
        0,
        halfWidth,
        0,
        0,
        halfWidth,
        0,
        0,
        halfWidth,
        -length,
        0,
        halfWidth,
        -length,
        0,
        -halfWidth,
        -length,
        0,
        -halfWidth,
        -length,
        0,
        -halfWidth,
        0,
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
  length: number,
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
      uLength: { value: length },
    },
    vertexShader: `
      uniform float uLength;
      varying float vAlong;

      void main() {
        vAlong = -position.y / max(uLength, 0.0001);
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
      varying float vAlong;

      void main() {
        if (uWave < 0.0) {
          discard;
        }
        float distFromLead = uWave - vAlong;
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

export class RectAoe implements EffectArea, TelegraphingBurst {
  readonly object: THREE.Group;

  private readonly length: number;
  private readonly halfWidth: number;
  private readonly color1: THREE.Color;
  private readonly color2: THREE.Color;
  private readonly geometry: THREE.PlaneGeometry;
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
    length: number,
    width: number,
    color1: number,
    color2: number,
    options: RectAoeWaveOptions = {},
  ) {
    this.length = length;
    this.halfWidth = width / 2;
    this.color1 = new THREE.Color(color1);
    this.color2 = new THREE.Color(color2);
    this.waveCount = THREE.MathUtils.clamp(options.waveCount ?? WAVE_COUNT, 1, MAX_WAVES);
    this.waveSpeed = Math.max(options.waveSpeed ?? WAVE_SPEED, 0.001);
    this.waveSpacing = Math.max(options.waveSpacing ?? WAVE_SPACING, 0);

    this.object = new THREE.Group();
    this.object.position.y = GROUND_MARK_HEIGHT;

    this.geometry = createRectGeometry(length, width);
    this.edgeGeometry = createRectEdgeGeometry(length, width);
    this.fillMaterial = createFillMaterial(color1);
    this.edgeMaterial = createEdgeMaterial(color1);
    this.waveMaterial = createWaveMaterial(color2, length, this.waveCount, this.waveSpacing);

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

  hide(): void {
    this.object.visible = false;
  }

  show(): void {
    this.object.visible = true;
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
    return (
      Math.abs(this.localPoint.x) <= this.halfWidth &&
      this.localPoint.z >= 0 &&
      this.localPoint.z <= this.length
    );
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
