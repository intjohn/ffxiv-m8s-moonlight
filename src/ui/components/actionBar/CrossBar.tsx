import { useMemo } from "react";
import styles from './CrossBar.module.css';
import BarButton from "./BarButton";
import { type AllAction, GAMEPAD_BUTTON_BIND_SLOT_TO_ACTION } from "@/skills/actions";
import { useGameStore } from "@/store/gameStore";
import { GamepadButtonBindCode, GamepadButtonBindSlot } from "@/controls/binding";
import { useKeyBind } from "@/ui/hooks/useKeyBind";

export interface CrossBarProps {
  disabled: boolean;
};

type CrossBarButton = Extract<GamepadButtonBindCode, 'DUp' | 'DDown' | 'DLeft' | 'DRight' | 'A' | 'B' | 'X' | 'Y'>;

const GAMEPAD_ACTION_LABEL_MAP = {
  skill1: 'Skill 1',
  skill2: 'Skill 2',
  skill3: 'Skill 3',
  skill4: 'Skill 4',
  ability1: 'Ability 1',
  ability2: 'Ability 2',
  jump: 'Jump',
  zoomTrigger: 'Zooming',
} as const satisfies Record<AllAction, string>;

type CrossBarButtonMetadata = {
  actionId: AllAction | '';
  label: string;
  ready: boolean;
};

function getButtonMetadata(
  bindSlot: GamepadButtonBindSlot | '',
  isAdvanced: boolean,
): CrossBarButtonMetadata {
  const actionId = bindSlot ? GAMEPAD_BUTTON_BIND_SLOT_TO_ACTION[bindSlot] ?? '' : '';
  return {
    actionId,
    label: actionId ? GAMEPAD_ACTION_LABEL_MAP[actionId] : '',
    ready: (!isAdvanced && (actionId === 'ability1' || actionId === 'ability2')) || !actionId,
  };
}

function getButtonMetadataMap(
  bind: Record<GamepadButtonBindSlot, GamepadButtonBindCode>,
  isAdvanced: boolean,
): Record<CrossBarButton, CrossBarButtonMetadata> {
  const bindCodetoSlotMap = Object.fromEntries(
    Object.entries(bind).map(([bindSlot, bindCode]) => [bindCode, bindSlot as GamepadButtonBindSlot])
  ) as Partial<Record<GamepadButtonBindCode, GamepadButtonBindSlot>>;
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

const CrossBar = ({ disabled }: CrossBarProps) => {
  const gameMode = useGameStore(state => state.gameMode);
  const isAdvanced = gameMode === 'advanced';

  const { gamepadButtonBindCodeMap } = useKeyBind();

  const crossBarButtonMetadata: Record<CrossBarButton, CrossBarButtonMetadata> = useMemo(() => {
    return getButtonMetadataMap(gamepadButtonBindCodeMap, isAdvanced);
  }, [gamepadButtonBindCodeMap, isAdvanced]);

  return (
    <div className={styles.crossBar}>
      <div className={styles.crossBarHalf}>
        {/* Left cross */}
        <div className={styles.crossSide}>
          {/* D-pad Left */}
          <BarButton {...crossBarButtonMetadata.DLeft} disabled={disabled} />
        </div>
        <div className={styles.crossMiddle}>
          <BarButton {...crossBarButtonMetadata.DUp} disabled={disabled} />
          <BarButton {...crossBarButtonMetadata.DDown} disabled={disabled} />
        </div>
        <div className={styles.crossSide}>
          {/* D-pad Right */}
          <BarButton {...crossBarButtonMetadata.DRight} disabled={disabled} />
        </div>
      </div>
      <div className={styles.crossBarHalf}>
        {/* Right cross */}
        <div className={styles.crossSide}>
          {/* X */}
          <BarButton {...crossBarButtonMetadata.X} disabled={disabled} />
        </div>
        <div className={styles.crossMiddle}>
          {/* Y */}
          <BarButton {...crossBarButtonMetadata.Y} disabled={disabled} />
          {/* A */}
          <BarButton {...crossBarButtonMetadata.A} disabled={disabled} />
        </div>
        <div className={styles.crossSide}>
          {/* B */}
          <BarButton {...crossBarButtonMetadata.B} disabled={disabled} />
        </div>
      </div>
    </div>
  );
};

export default CrossBar;
