// binding.ts calls isMacOS() while the module loads.
if (typeof globalThis.navigator === 'undefined') {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: '' },
  });
}
