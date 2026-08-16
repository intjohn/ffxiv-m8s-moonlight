import { useMemo } from "react";
import { gameEventSystem } from "@/events/gameEventSystem";
import BarButton, { type BarButtonHandle } from "./BarButton";
import type { AllAction, AttackAction } from "@/skills/actions";
import { useGameStore } from "@/store/gameStore";
import styles from './HotBar.module.css';
import { useKeyBind } from "@/ui/hooks/useKeyBind";
import { KeyboardBindCode, KeyboardBindSlot, KEYBOARD_BIND_CODE_KEY_LABEL_MAP } from "@/controls/binding";

const ACTION_BIND_SLOT_MAP: Record<AttackAction, KeyboardBindSlot> = {
  skill1: 'skill1',
  skill2: 'skill2',
  skill3: 'skill3',
  skill4: 'skill4',
  ability1: 'ability1',
  ability2: 'ability2',
};

export interface HotBarProps {
  disabled: boolean;
  onButtonMount: (actionId: AllAction, handle: BarButtonHandle | null) => void;
}

const getHotBarLabel = (bindCode: KeyboardBindCode): { keyBase: string; keyMod?: string } => {
  const { modifier, key } = bindCode;
  return { keyBase: KEYBOARD_BIND_CODE_KEY_LABEL_MAP[key], keyMod: modifier };
}

const onButtonMouseDown = (actionId: string) => {
  gameEventSystem.emit('hotbarClick', { actionId: actionId as AttackAction });
}

const HotBar = ({ disabled, onButtonMount }: HotBarProps) => {
  const gameMode = useGameStore(state => state.gameMode);
  const isAdvanced = gameMode === 'advanced';

  const { keyboardBindCodeMap } = useKeyBind();

  const onButtonMountMap = useMemo(() => Object.fromEntries(
    Object.keys(ACTION_BIND_SLOT_MAP).map((action) => [
      action,
      (handle: BarButtonHandle | null) => onButtonMount(action as AttackAction, handle)
    ])
  ), [keyboardBindCodeMap]);

  return (
    <div className={styles.hotBar}>
      {isAdvanced && (
        <div className={styles.abilityRow}>
        <BarButton isSmall actionId="ability1" {...getHotBarLabel(keyboardBindCodeMap.ability1)} onButtonMount={onButtonMountMap.ability1} onMouseDown={onButtonMouseDown} disabled={disabled} ready={false} />
        <BarButton isSmall actionId="ability2" {...getHotBarLabel(keyboardBindCodeMap.ability2)} onButtonMount={onButtonMountMap.ability2} onMouseDown={onButtonMouseDown} disabled={disabled} ready={false} />
        </div>
      )}
      <div className={styles.skillRow}>
        <BarButton actionId="skill1" {...getHotBarLabel(keyboardBindCodeMap.skill1)} onButtonMount={onButtonMountMap.skill1} onMouseDown={onButtonMouseDown} disabled={disabled} />
        <BarButton actionId="skill2" {...getHotBarLabel(keyboardBindCodeMap.skill2)} onButtonMount={onButtonMountMap.skill2} onMouseDown={onButtonMouseDown} disabled={disabled} />
        <BarButton actionId="skill3" {...getHotBarLabel(keyboardBindCodeMap.skill3)} onButtonMount={onButtonMountMap.skill3} onMouseDown={onButtonMouseDown} disabled={disabled} />
        <BarButton actionId="skill4" {...getHotBarLabel(keyboardBindCodeMap.skill4)} onButtonMount={onButtonMountMap.skill4} onMouseDown={onButtonMouseDown} disabled={disabled} />
      </div>
    </div>
  );
};

export default HotBar;