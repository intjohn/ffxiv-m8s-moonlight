const STORAGE_KEY = 'inputDevice';

export type InputDevice = 'keyboard' | 'gamepad';

const DEFAULT_DEVICE: InputDevice = 'keyboard';

export function loadInputDevice(): InputDevice {
  return localStorage.getItem(STORAGE_KEY) === 'gamepad' ? 'gamepad' : DEFAULT_DEVICE;
}

export function saveInputDevice(device: InputDevice) {
  localStorage.setItem(STORAGE_KEY, device);
}
