import { useRef, useState } from 'react';
import type {
  BindWrapper,
  KeyboardBindCode,
  KeyboardBindSlot,
  GamepadButtonBindCode,
  GamepadButtonBindSlot,
} from '@/controls/binding';
import { loadKeyBindConfig } from '@/controls/binding';

export const useKeyBind = () => {
  const bindWrapperRef = useRef<BindWrapper>(null);
  if (!bindWrapperRef.current) {
    bindWrapperRef.current = loadKeyBindConfig();
  }

  const [keyboardBindCodeMap] = useState<Record<KeyboardBindSlot, KeyboardBindCode>>(() => {
    return bindWrapperRef.current!.keyboard.getBindCopy();
  });

  const [gamepadButtonBindCodeMap] = useState<Record<GamepadButtonBindSlot, GamepadButtonBindCode>>(
    () => {
      return bindWrapperRef.current!.gamepad.button.getBindCopy();
    },
  );

  return {
    keyboardBindCodeMap,
    gamepadButtonBindCodeMap,
  };
};
