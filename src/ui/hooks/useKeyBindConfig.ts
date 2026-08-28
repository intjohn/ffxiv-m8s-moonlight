import { useCallback, useRef, useState } from 'react';
import type {
  BindWrapper,
  GamepadButtonBindCode,
  GamepadButtonBindSlot,
  GamepadToggleBindSlot,
  KeyboardBindSlot,
} from '@/controls/binding';
import {
  loadKeyBindConfig,
  saveKeyBindConfig,
  gamepadButtonBindCodeKeySchema,
} from '@/controls/binding';
import { buttonIdPressed, getBindKey } from '@/controls/gamepadController';
import { getKeyboardBindCodeFromEvent } from '@/controls/keyboardMouseController';
import { GamepadTriggerManager } from '@/controls/gamepadTriggerManager';
import { useGameStore } from '@/store/gameStore';
import { useControlStore } from '@/store/controlStore';
import { GAMEPAD_BUTTON_NAME_ID_MAP } from '@/controls/gamepad.ts';

export const useKeyBindConfig = () => {
  const bindWrapperRef = useRef<BindWrapper>(null);
  if (!bindWrapperRef.current) {
    bindWrapperRef.current = loadKeyBindConfig();
  }

  const [keyboardBindLabelMap, setKeyboardBindLabelMap] = useState<
    Record<KeyboardBindSlot, string>
  >(() => {
    return bindWrapperRef.current!.keyboard.getLabelMap();
  });

  const [gamepadButtonBindLabelMap, setGamepadButtonBindLabelMap] = useState<
    Record<GamepadButtonBindSlot, string>
  >(() => {
    return bindWrapperRef.current!.gamepad.button.getLabelMap();
  });

  const [gamepadToggleBindMap, setGamepadToggleBindMap] = useState<
    Record<GamepadToggleBindSlot, boolean>
  >(() => {
    return bindWrapperRef.current!.gamepad.toggle.getBindCopy();
  });

  const [keyboardListeningSlot, setKeyboardListeningSlot] = useState<KeyboardBindSlot | null>(null);
  const [gamepadButtonListeningSlot, setGamepadButtonListeningSlot] =
    useState<GamepadButtonBindSlot | null>(null);

  const cleanUpListenerRef = useRef<() => void>(null);
  const gamepadPollingIdRef = useRef<number | null>(null);

  const gamepadTriggerMode = useGameStore(state => state.gamepadTriggerMode);

  const setGamepadTriggerState = useControlStore(state => state.setGamepadTriggerState);

  const stopListening = useCallback(() => {
    cleanUpListenerRef.current?.();
    cleanUpListenerRef.current = null;
    setKeyboardListeningSlot(null);
    setGamepadButtonListeningSlot(null);
    setGamepadTriggerState('');
  }, [setGamepadTriggerState]);

  const startKeyboardListening = useCallback(
    (slot: KeyboardBindSlot) => {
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
    },
    [stopListening],
  );

  const startGamepadButtonListening = useCallback(
    (slot: GamepadButtonBindSlot) => {
      cleanUpListenerRef.current?.();
      cleanUpListenerRef.current = null;
      setGamepadButtonListeningSlot(slot);

      const gamepadTriggerManager = new GamepadTriggerManager(gamepadTriggerMode);
      let lastTs: number | null = null;

      // Memorize previously pressed buttons
      const prev = new Map<string, boolean>();

      const pollGamepadBindPress = (dt: number): GamepadButtonBindCode | null => {
        const pads = navigator.getGamepads();
        for (const pad of pads) {
          if (!pad) continue;

          // Get gamepad trigger state
          gamepadTriggerManager.update(dt, pad);

          // Then monitor buttons based on trigger state
          for (const bindCodeKey of gamepadButtonBindCodeKeySchema.options) {
            const pressed = buttonIdPressed(pad, GAMEPAD_BUTTON_NAME_ID_MAP[bindCodeKey]);
            const triggerState = useControlStore.getState().gamepadTriggerState;
            const bindKey = getBindKey({ key: bindCodeKey, trigger: triggerState });
            const was = prev.get(bindKey) ?? false;
            prev.set(bindKey, pressed);
            if (pressed && !was) return { key: bindCodeKey, trigger: triggerState };
          }

          return null;
        }
        return null;
      };

      const pollGamepadListening = (ts: number) => {
        const dt = lastTs === null ? 0 : (ts - lastTs) / 1000;
        lastTs = ts;
        const pressed = pollGamepadBindPress(dt);
        if (pressed !== null) {
          bindWrapperRef.current!.gamepad.button.update(slot, pressed);
          setGamepadButtonBindLabelMap(bindWrapperRef.current!.gamepad.button.getLabelMap());
          saveKeyBindConfig(bindWrapperRef.current!);
          stopListening();
          return;
        }
        gamepadPollingIdRef.current = requestAnimationFrame(pollGamepadListening);
      };

      gamepadPollingIdRef.current = requestAnimationFrame(pollGamepadListening);

      cleanUpListenerRef.current = () => {
        cancelAnimationFrame(gamepadPollingIdRef.current!);
        gamepadPollingIdRef.current = null;
      };
    },
    [gamepadTriggerMode, stopListening],
  );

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
