import { useCallback, useRef, useState } from 'react';
import type { BindWrapper, GamepadButtonBindCode, GamepadButtonBindSlot, GamepadToggleBindSlot, KeyboardBindSlot } from '@/controls/binding';
import { loadKeyBindConfig, saveKeyBindConfig, gamepadButtonBindCodeSchema } from '@/controls/binding';
import { buttonPressed } from '@/controls/gamepadController';
import { getKeyboardBindCodeFromEvent } from '@/controls/keyboardMouseController';

export const useKeyBindConfig = () => {
  const bindWrapperRef = useRef<BindWrapper>(null);
  if (!bindWrapperRef.current) {
    bindWrapperRef.current = loadKeyBindConfig();
  }

  const [keyboardBindLabelMap, setKeyboardBindLabelMap] = useState<Record<KeyboardBindSlot, string>>(() => {
    return bindWrapperRef.current!.keyboard.getLabelMap();
  });

  const [gamepadButtonBindLabelMap, setGamepadButtonBindLabelMap] = useState<Record<GamepadButtonBindSlot, string>>(() => {
    return bindWrapperRef.current!.gamepad.button.getLabelMap();
  });

  const [gamepadToggleBindMap, setGamepadToggleBindMap] = useState<Record<GamepadToggleBindSlot, boolean>>(() => {
    return bindWrapperRef.current!.gamepad.toggle.getBindCopy();
  });

  const [keyboardListeningSlot, setKeyboardListeningSlot] = useState<KeyboardBindSlot | null>(null);
  const [gamepadButtonListeningSlot, setGamepadButtonListeningSlot] = useState<GamepadButtonBindSlot | null>(null);

  const cleanUpListenerRef = useRef<() => void>(null);
  const gamepadPollingIdRef = useRef<number | null>(null);

  const startKeyboardListening = useCallback((slot: KeyboardBindSlot) => {
    cleanUpListenerRef.current?.();
    cleanUpListenerRef.current = null;
    setKeyboardListeningSlot(slot);

    const listener = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.code === 'Escape') {
        stopListening(); // Stop listening if Escape is pressed
        return;
      }

      const bindCode = getKeyboardBindCodeFromEvent(e);
      if (!bindCode) return; // Continue listening if not supported bind code

      bindWrapperRef.current!.keyboard.update(slot, bindCode);
      setKeyboardBindLabelMap(bindWrapperRef.current!.keyboard.getLabelMap());
      saveKeyBindConfig(bindWrapperRef.current!);

      stopListening(); // Stop listening if bind code is applied
    };

    document.addEventListener('keydown', listener);
    cleanUpListenerRef.current = () => {
      document.removeEventListener('keydown', listener);
    };
  }, []);


  const startGamepadButtonListening = useCallback((slot: GamepadButtonBindSlot) => {
    cleanUpListenerRef.current?.();
    cleanUpListenerRef.current = null;
    setGamepadButtonListeningSlot(slot);

    // Memorize previously pressed buttons
    const prev = new Map<GamepadButtonBindCode, boolean>();

    const pollGamepadBindPress = (): GamepadButtonBindCode | null => {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (!pad) continue;
        for (const bindCode of gamepadButtonBindCodeSchema.options) {
          const pressed = buttonPressed(pad, bindCode);
          const was = prev.get(bindCode) ?? false;
          prev.set(bindCode, pressed);
          if (pressed && !was) return bindCode;
        }
      }
      return null;
    }

    // Seed current presses so already-held buttons don't immediately bind.
    pollGamepadBindPress();

    const pollGamepadListening = () => {
      const pressed = pollGamepadBindPress();
      if (pressed !== null) {
        bindWrapperRef.current!.gamepad.button.update(slot, pressed);
        setGamepadButtonBindLabelMap(bindWrapperRef.current!.gamepad.button.getLabelMap());
        saveKeyBindConfig(bindWrapperRef.current!);
        stopListening();
        return;
      }
      gamepadPollingIdRef.current = requestAnimationFrame(pollGamepadListening);
    }

    gamepadPollingIdRef.current = requestAnimationFrame(pollGamepadListening);

    cleanUpListenerRef.current = () => {
      cancelAnimationFrame(gamepadPollingIdRef.current!);
      gamepadPollingIdRef.current = null;
    };
  }, []);

  const stopListening = useCallback(() => {
    cleanUpListenerRef.current?.();
    cleanUpListenerRef.current = null;
    setKeyboardListeningSlot(null);
    setGamepadButtonListeningSlot(null);
  }, []);

  const switchGamepadToggle = useCallback((value: boolean, slot: GamepadToggleBindSlot) => {
    bindWrapperRef.current!.gamepad.toggle.update(slot, value);
    setGamepadToggleBindMap(bindWrapperRef.current!.gamepad.toggle.getBindCopy());
    saveKeyBindConfig(bindWrapperRef.current!);
  }, []);

  return {
    keyboardBindLabelMap,
    gamepadButtonBindLabelMap,
    gamepadToggleBindMap,
    startKeyboardListening,
    startGamepadButtonListening,
    stopListening,
    switchGamepadToggle,
    keyboardListeningSlot,
    gamepadButtonListeningSlot,
  };
};
