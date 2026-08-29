import { DEFAULT_AUDIO_VOLUME, MAX_AUDIO_VOLUME, MIN_AUDIO_VOLUME } from '@/constants';

const AUDIO_VOLUME_STORAGE_KEY = 'audioVolume';

function clampAudioVolume(value: number): number {
  return Math.max(MIN_AUDIO_VOLUME, Math.min(MAX_AUDIO_VOLUME, Math.round(value)));
}

export function loadAudioVolume(): number {
  const stored = localStorage.getItem(AUDIO_VOLUME_STORAGE_KEY);
  if (stored == null) return DEFAULT_AUDIO_VOLUME;
  const n = Number(stored);
  if (!Number.isFinite(n)) return DEFAULT_AUDIO_VOLUME;
  return clampAudioVolume(n);
}

export function saveAudioVolume(audioVolume: number) {
  localStorage.setItem(AUDIO_VOLUME_STORAGE_KEY, String(clampAudioVolume(audioVolume)));
}
