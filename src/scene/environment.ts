import * as THREE from 'three';
import { FIELD_RADIUS } from '../constants.ts';

const SKY_ZENITH = new THREE.Color(0x4a90d9);
const SKY_HORIZON = new THREE.Color(0xb8d4f0);
const FOG_COLOR = 0xb8d4f0;

function createCloudTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b8d4f0';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 80; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 30 + Math.random() * 80;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.4, 'rgba(255, 255, 255, 0.6)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  return texture;
}

export class Environment {
  private cloudLayers: { mesh: THREE.Mesh; speed: number }[] = [];
  private cloudTime = 0;

  constructor(private scene: THREE.Scene) {
    this.createSkyDome();
    this.createCloudLayers();
    this.createPlatformRim();
    scene.fog = new THREE.Fog(FOG_COLOR, 35, 130);
    scene.background = SKY_HORIZON.clone();
  }

  private createSkyDome() {
    const skyGeo = new THREE.SphereGeometry(400, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: SKY_ZENITH },
        uHorizon: { value: SKY_HORIZON },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = smoothstep(-0.05, 0.6, h);
          gl_FragColor = vec4(mix(uHorizon, uZenith, t), 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.renderOrder = -2;
    this.scene.add(sky);
  }

  private createCloudLayers() {
    const cloudTexture = createCloudTexture();

    const layerDefs = [
      { y: -25, scale: 300, opacity: 0.85, speed: 0.008 },
      { y: -45, scale: 400, opacity: 0.7, speed: 0.005 },
      { y: -70, scale: 500, opacity: 0.55, speed: 0.003 },
    ];

    for (const def of layerDefs) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(def.scale, def.scale),
        new THREE.MeshBasicMaterial({
          map: cloudTexture.clone(),
          transparent: true,
          opacity: def.opacity,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = def.y;
      mesh.renderOrder = -1;
      this.scene.add(mesh);
      this.cloudLayers.push({ mesh, speed: def.speed });
    }
  }

  private createPlatformRim() {
    const underside = new THREE.Mesh(
      new THREE.CylinderGeometry(FIELD_RADIUS, FIELD_RADIUS * 0.95, 3, 64, 1, true),
      new THREE.MeshLambertMaterial({ color: 0x6a5a4a, side: THREE.DoubleSide }),
    );
    underside.position.y = -1.5;
    this.scene.add(underside);
  }

  update(delta: number) {
    this.cloudTime += delta;
    for (const layer of this.cloudLayers) {
      const mat = layer.mesh.material as THREE.MeshBasicMaterial;
      const map = mat.map as THREE.CanvasTexture;
      if (map) {
        map.offset.x = (this.cloudTime * layer.speed) % 1;
        map.offset.y = (this.cloudTime * layer.speed * 0.3) % 1;
      }
    }
  }
}
