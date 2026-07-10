import { CAMERA_TILT_MAX, CAMERA_TILT_MIN } from '../constants.ts';

const STORAGE_KEY = 'tiltCamera';

export function clampTiltCamera(value: number): number {
  return Math.max(CAMERA_TILT_MIN, Math.min(CAMERA_TILT_MAX, Math.round(value)));
}

export function loadTiltCamera(): number {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored == null) return CAMERA_TILT_MIN;
  const n = Number(stored);
  if (!Number.isFinite(n)) return CAMERA_TILT_MIN;
  return clampTiltCamera(n);
}

export function saveTiltCamera(value: number) {
  localStorage.setItem(STORAGE_KEY, String(clampTiltCamera(value)));
}
