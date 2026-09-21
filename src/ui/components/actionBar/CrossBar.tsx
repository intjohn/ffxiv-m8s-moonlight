import { useMemo } from 'react';
import styles from './CrossBar.module.css';
import BarButton from './BarButton';
import { type GamepadButtonAction, GAMEPAD_BUTTON_BIND_SLOT_TO_ACTION } from '@/skills/actions';
import { useGameStore } from '@/store/gameStore';
import {
  GamepadButtonBindCode,
  GamepadButtonBindCodeKey,
  GamepadButtonBindSlot,
} from '@/controls/binding';
import { useKeyBind } from '@/ui/hooks/useKeyBind';
import clsx from 'clsx';
import { useControlStore, type GamepadTriggerState } from '@/store/controlStore';

export interface CrossBarProps {
  disabled: boolean;
}

type CrossBarButton = Extract<
  GamepadButtonBindCodeKey,
  'DUp' | 'DDown' | 'DLeft' | 'DRight' | 'A' | 'B' | 'X' | 'Y'
>;

const GAMEPAD_ACTION_LABEL_MAP = {
  skill1: 'Skill 1',
  skill2: 'Skill 2',
  skill3: 'Skill 3',
  skill4: 'Skill 4',
  ability1: 'Ability 1',
  ability2: 'Ability 2',
  jump: 'Jump',
  sprint: 'Sprint',
  armLength: 'Arm Length',
} as const satisfies Record<GamepadButtonAction, string>;

type CrossBarButtonMetadata = {
  actionId: GamepadButtonAction | '';
  label: string;
  ready: boolean;
};

function getButtonMetadata(
  bindSlot: GamepadButtonBindSlot | '',
  isAdvanced: boolean,
): CrossBarButtonMetadata {
  const actionId = bindSlot ? (GAMEPAD_BUTTON_BIND_SLOT_TO_ACTION[bindSlot] ?? '') : '';
  const filterred = ['ability1', 'ability2'].includes(actionId) && !isAdvanced ? '' : actionId;
  return {
    actionId: filterred,
    label: filterred ? GAMEPAD_ACTION_LABEL_MAP[filterred] : '',
    ready: !filterred,
  };
}

function getButtonMetadataMap(
  bind: Record<GamepadButtonBindSlot, GamepadButtonBindCode>,
  isAdvanced: boolean,
  trigger: GamepadTriggerState,
): Record<CrossBarButton, CrossBarButtonMetadata> {
  const bindCodetoSlotMap = Object.fromEntries(
    Object.entries(bind)
      .filter(([_, bindCode]) => bindCode.trigger === trigger)
      .map(([bindSlot, bindCode]) => [bindCode.key, bindSlot as GamepadButtonBindSlot]),
  ) as Partial<Record<GamepadButtonBindCodeKey, GamepadButtonBindSlot>>;
  return {
    DUp: getButtonMetadata(bindCodetoSlotMap['DUp'] ?? '', isAdvanced),
    DDown: getButtonMetadata(bindCodetoSlotMap['DDown'] ?? '', isAdvanced),
    DLeft: getButtonMetadata(bindCodetoSlotMap['DLeft'] ?? '', isAdvanced),
    DRight: getButtonMetadata(bindCodetoSlotMap['DRight'] ?? '', isAdvanced),
    A: getButtonMetadata(bindCodetoSlotMap['A'] ?? '', isAdvanced),
    B: getButtonMetadata(bindCodetoSlotMap['B'] ?? '', isAdvanced),
    X: getButtonMetadata(bindCodetoSlotMap['X'] ?? '', isAdvanced),
    Y: getButtonMetadata(bindCodetoSlotMap['Y'] ?? '', isAdvanced),
  };
}

function getCrossBarNode(
  metadata: Record<CrossBarButton, CrossBarButtonMetadata>,
  disabled: boolean,
  className?: string,
) {
  return (
    <div className={clsx(styles.crossBar, className)}>
      <div className={styles.crossBarHalf}>
        {/* Left cross */}
        <div className={styles.crossSide}>
          {/* D-pad Left */}
          <BarButton {...metadata.DLeft} disabled={disabled} />
        </div>
        <div className={styles.crossMiddle}>
          <BarButton {...metadata.DUp} disabled={disabled} />
          <BarButton {...metadata.DDown} disabled={disabled} />
        </div>
        <div className={styles.crossSide}>
          {/* D-pad Right */}
          <BarButton {...metadata.DRight} disabled={disabled} />
        </div>
      </div>
      <div className={styles.crossBarHalf}>
        {/* Right cross */}
        <div className={styles.crossSide}>
          {/* X */}
          <BarButton {...metadata.X} disabled={disabled} />
        </div>
        <div className={styles.crossMiddle}>
          {/* Y */}
          <BarButton {...metadata.Y} disabled={disabled} />
          {/* A */}
          <BarButton {...metadata.A} disabled={disabled} />
        </div>
        <div className={styles.crossSide}>
          {/* B */}
          <BarButton {...metadata.B} disabled={disabled} />
        </div>
      </div>
    </div>
  );
}

const CrossBar = ({ disabled }: CrossBarProps) => {
  const gameMode = useGameStore(state => state.gameMode);
  const isAdvanced = gameMode === 'advanced';

  const { gamepadButtonBindCodeMap } = useKeyBind();

  const crossBarButtonMetadata: Record<CrossBarButton, CrossBarButtonMetadata> = useMemo(() => {
    return getButtonMetadataMap(gamepadButtonBindCodeMap, isAdvanced, '');
  }, [gamepadButtonBindCodeMap, isAdvanced]);

  const crossBarLeftButtonMetadata: Record<CrossBarButton, CrossBarButtonMetadata> = useMemo(() => {
    return getButtonMetadataMap(gamepadButtonBindCodeMap, isAdvanced, 'LT');
  }, [gamepadButtonBindCodeMap, isAdvanced]);

  const crossBarRightButtonMetadata: Record<CrossBarButton, CrossBarButtonMetadata> =
    useMemo(() => {
      return getButtonMetadataMap(gamepadButtonBindCodeMap, isAdvanced, 'RT');
    }, [gamepadButtonBindCodeMap, isAdvanced]);

  const gamepadTrigger = useControlStore(state => state.gamepadTriggerState);

  return (
    <>
      {gamepadTrigger === '' && getCrossBarNode(crossBarButtonMetadata, disabled)}
      {gamepadTrigger === 'LT' && getCrossBarNode(crossBarLeftButtonMetadata, disabled)}
      {gamepadTrigger === 'RT' && getCrossBarNode(crossBarRightButtonMetadata, disabled)}
    </>
  );
};

export default CrossBar;
