import {
  CAMERA_DISTANCE_MAX,
  CAMERA_DISTANCE_MIN,
  DEFAULT_CAMERA_DISTANCE,
} from '../constants.ts';

const STORAGE_KEY = 'cameraDistance';

export function clampCameraDistance(value: number): number {
  return Math.max(CAMERA_DISTANCE_MIN, Math.min(CAMERA_DISTANCE_MAX, value));
}

export function loadCameraDistance(): number {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored == null) return DEFAULT_CAMERA_DISTANCE;
  const n = Number(stored);
  if (!Number.isFinite(n)) return DEFAULT_CAMERA_DISTANCE;
  return clampCameraDistance(n);
}

export function saveCameraDistance(value: number) {
  localStorage.setItem(STORAGE_KEY, String(clampCameraDistance(value)));
}
