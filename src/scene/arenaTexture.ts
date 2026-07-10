import * as THREE from 'three';
import { DANGER_ZONE_RADIUS, FIELD_RADIUS } from '../constants.ts';

const DANGER_NORM = DANGER_ZONE_RADIUS / FIELD_RADIUS;
const METALLIC_START = 0.74;
const METALLIC_END = DANGER_NORM - 0.015;
const GLOW_OUTER_START = 0.94;

function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise2d(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2d(x * freq, y * freq);
    amp *= 0.5;
    freq *= 2;
  }
  return value;
}

function rockyColor(px: number, py: number, r: number): [number, number, number] {
  const n = fbm(px * 0.012, py * 0.012, 5);
  const fine = fbm(px * 0.04, py * 0.04, 3) * 0.25;
  const blend = n + fine;

  const crack = Math.abs(fbm(px * 0.06 + 3.7, py * 0.06 - 1.2, 3) - 0.5);
  const crackDark = crack < 0.04 ? 0.55 : 1;

  const edgeFade = Math.min(1, (METALLIC_START - r) / 0.08);
  const base = 0.35 + blend * 0.35;
  return [
    (70 + base * 60) * crackDark * edgeFade + 50 * (1 - edgeFade),
    (65 + base * 50) * crackDark * edgeFade + 48 * (1 - edgeFade),
    (58 + base * 42) * crackDark * edgeFade + 45 * (1 - edgeFade),
  ];
}

function metallicColor(angle: number, r: number): [number, number, number] {
  const segments = 36;
  const t = ((angle + Math.PI) / (Math.PI * 2)) * segments;
  const segFrac = t - Math.floor(t);
  const panel = segFrac < 0.04 || segFrac > 0.96 ? 0.45 : 0.85 + segFrac * 0.2;
  const groove = Math.sin(t * Math.PI * 2) * 0.5 + 0.5;
  const grey = 115 + groove * 35;
  const radialShade = 0.9 + (r - METALLIC_START) * 0.5;
  return [grey * panel * radialShade, grey * panel * radialShade, (grey + 12) * panel * radialShade];
}

function dangerZoneColor(px: number, py: number, angle: number, r: number): [number, number, number] {
  const swirl = fbm(
    px * 0.025 + Math.cos(angle * 4) * 30,
    py * 0.025 + Math.sin(angle * 4) * 30,
    4
  );
  const marble = fbm(px * 0.05 - 20, py * 0.05 + 10, 3);
  const mix = swirl * 0.6 + marble * 0.4;
  const t = (r - DANGER_NORM) / (GLOW_OUTER_START - DANGER_NORM);
  return [
    35 + mix * 40 + t * 15,
    38 + mix * 35 + t * 20,
    50 + mix * 70 + t * 40,
  ];
}

function cyanGlow(r: number, center: number, width: number): [number, number, number] {
  const dist = Math.abs(r - center) / width;
  const intensity = Math.max(0, 1 - dist * dist);
  return [
    30 + intensity * 50,
    140 + intensity * 115,
    180 + intensity * 75,
  ];
}

function blendColors(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export function createArenaFloorTexture(size = 1024): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;

  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2 - 2;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const r = dist / maxR;
      const angle = Math.atan2(dy, dx);
      const idx = (py * size + px) * 4;

      if (r > 1.02) {
        data[idx + 3] = 0;
        continue;
      }

      let color: [number, number, number];

      if (r < METALLIC_START) {
        color = rockyColor(px, py, r);
      } else if (r < METALLIC_END) {
        color = metallicColor(angle, r);
      } else if (r < DANGER_NORM + 0.008) {
        const innerGlow = cyanGlow(r, DANGER_NORM, 0.012);
        const metal = metallicColor(angle, r);
        const t = (r - METALLIC_END) / (DANGER_NORM + 0.008 - METALLIC_END);
        color = blendColors(metal, innerGlow, t * 0.7 + 0.3);
      } else if (r < GLOW_OUTER_START) {
        color = dangerZoneColor(px, py, angle, r);
      } else {
        const outerGlow = cyanGlow(r, 1.0, 0.04);
        const danger = dangerZoneColor(px, py, angle, r);
        const t = (r - GLOW_OUTER_START) / (1.0 - GLOW_OUTER_START);
        color = blendColors(danger, outerGlow, t);
      }

      const edgeAlpha = r > 0.98 ? Math.max(0, (1.02 - r) / 0.04) * 255 : 255;
      data[idx] = Math.min(255, color[0]);
      data[idx + 1] = Math.min(255, color[1]);
      data[idx + 2] = Math.min(255, color[2]);
      data[idx + 3] = edgeAlpha;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  ctx.strokeStyle = 'rgba(25, 20, 18, 0.45)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 28; i++) {
    const startAngle = hash(i, 0) * Math.PI * 2;
    const startR = hash(i, 1) * METALLIC_START * 0.7;
    const sx = cx + Math.cos(startAngle) * startR * maxR;
    const sy = cy + Math.sin(startAngle) * startR * maxR;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    let cx2 = sx;
    let cy2 = sy;
    const segments = 4 + Math.floor(hash(i, 2) * 5);
    for (let s = 0; s < segments; s++) {
      const segAngle = startAngle + (hash(i, s + 3) - 0.5) * 1.8;
      const segLen = (hash(i, s + 10) * 0.15 + 0.05) * maxR;
      cx2 += Math.cos(segAngle) * segLen;
      cy2 += Math.sin(segAngle) * segLen;
      ctx.lineTo(cx2, cy2);
    }
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 4;
  return texture;
}
