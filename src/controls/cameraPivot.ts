import { z } from 'zod';

const STORAGE_KEY = 'disableCameraPivot';

export function loadDisableCameraPivot(): boolean {
  return z
    .enum(['false', 'False', 'FALSE'])
    .transform(value => value.toLowerCase() !== 'false')
    .catch(true)
    .parse(localStorage.getItem(STORAGE_KEY));
}

export function saveDisableCameraPivot(value: boolean) {
  localStorage.setItem(STORAGE_KEY, value.toString());
}
