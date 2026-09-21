import { gameEventSystem } from '@/events/gameEventSystem';
import BarButton from './BarButton';
import type { AllAction } from '@/skills/actions';
import { useGameStore } from '@/store/gameStore';
import styles from './HotBar.module.css';
import { useKeyBind } from '@/ui/hooks/useKeyBind';
import {
  KeyboardBindCode,
  KeyboardBindSlot,
  KEYBOARD_BIND_CODE_KEY_LABEL_MAP,
} from '@/controls/binding';
import { KEYBOARD_BIND_SLOT_TO_ACTION } from '@/skills/actions';
import { capitalize } from '@/utils/utils';

export interface HotBarProps {
  disabled: boolean;
}

const getHotBarLabel = (
  bindSlot: KeyboardBindSlot,
  bindCode: KeyboardBindCode,
): { label: string; keyBase: string; keyMod?: string } => {
  const { modifier, key } = bindCode;
  const label = capitalize(KEYBOARD_BIND_SLOT_TO_ACTION[bindSlot] ?? bindSlot);
  return { label, keyBase: KEYBOARD_BIND_CODE_KEY_LABEL_MAP[key], keyMod: modifier };
};

const onButtonMouseDown = (actionId: string) => {
  gameEventSystem.emit('hotbarClick', { actionId: actionId as AllAction });
};

const HotBar = ({ disabled }: HotBarProps) => {
  const gameMode = useGameStore(state => state.gameMode);
  const isAdvanced = gameMode === 'advanced';

  const { keyboardBindCodeMap } = useKeyBind();

  return (
    <div className={styles.hotBar}>
      <div className={styles.abilityRow}>
        {isAdvanced && (
          <BarButton
            isSmall
            actionId="ability1"
            {...getHotBarLabel('ability1', keyboardBindCodeMap.ability1)}
            onMouseDown={onButtonMouseDown}
            disabled={disabled}
            ready={false}
          />
        )}
        {isAdvanced && (
          <BarButton
            isSmall
            actionId="ability2"
            {...getHotBarLabel('ability2', keyboardBindCodeMap.ability2)}
            onMouseDown={onButtonMouseDown}
            disabled={disabled}
            ready={false}
          />
        )}
        <BarButton
          isSmall
          actionId="sprint"
          {...getHotBarLabel('sprint', keyboardBindCodeMap.sprint)}
          onMouseDown={onButtonMouseDown}
          disabled={disabled}
          ready={false}
        />
        <BarButton
          isSmall
          actionId="armLength"
          {...getHotBarLabel('armLength', keyboardBindCodeMap.armLength)}
          onMouseDown={onButtonMouseDown}
          disabled={disabled}
          ready={false}
        />
      </div>
      <div className={styles.skillRow}>
        <BarButton
          actionId="skill1"
          {...getHotBarLabel('skill1', keyboardBindCodeMap.skill1)}
          onMouseDown={onButtonMouseDown}
          disabled={disabled}
        />
        <BarButton
          actionId="skill2"
          {...getHotBarLabel('skill2', keyboardBindCodeMap.skill2)}
          onMouseDown={onButtonMouseDown}
          disabled={disabled}
        />
        <BarButton
          actionId="skill3"
          {...getHotBarLabel('skill3', keyboardBindCodeMap.skill3)}
          onMouseDown={onButtonMouseDown}
          disabled={disabled}
        />
        <BarButton
          actionId="skill4"
          {...getHotBarLabel('skill4', keyboardBindCodeMap.skill4)}
          onMouseDown={onButtonMouseDown}
          disabled={disabled}
        />
      </div>
    </div>
  );
};

export default HotBar;
