import CloseButton from '../button/CloseButton';
import clsx from 'clsx';
import styles from './DetailConfig.module.css';
import { InputDevice } from '@/controls/inputDevice';
import { type MovementMode } from '@/controls/movementMode';
import { useMemo, useEffect, useCallback } from 'react';
import type {
  KeyboardBindSlot,
  GamepadButtonBindSlot,
  GamepadToggleBindSlot,
} from '@/controls/binding';
import SwitchButton from '../switchButton/SwitchButton';
import KeyBindButton from '../keyBindButton/KeyBindButton';
import { useKeyBindConfig } from '@/ui/hooks/useKeyBindConfig';
import { GamepadTriggerMode, useGameStore } from '@/store/gameStore';
import { CAMERA_TILT_MIN, CAMERA_TILT_MAX, MIN_AUDIO_VOLUME, MAX_AUDIO_VOLUME } from '@/constants';
import Slider from '../slider/Slider';

interface KeyBindUiItem<T> {
  slot: T;
  label: string;
  type: 'keyBindButton';
  isReadOnly?: boolean;
}

interface KeyboardBindUiSchema {
  movementControl: {
    sectionTitle: string;
    items: KeyBindUiItem<KeyboardBindSlot>[];
  };
  combatSkills: {
    sectionTitle: string;
    items: KeyBindUiItem<KeyboardBindSlot>[];
  };
}

interface ToggleUiItem<T> {
  slot: T;
  label: string;
  type: 'switchButton';
  isReadOnly?: boolean;
  options: [{ label: 'ON'; value: true }, { label: 'OFF'; value: false }];
  selectedValue: boolean;
}

type GamepadBindUiItem = KeyBindUiItem<GamepadButtonBindSlot> | ToggleUiItem<GamepadToggleBindSlot>;

interface GamepadBindUiSchema {
  movementControl: {
    sectionTitle: string;
    items: GamepadBindUiItem[];
  };
  combatSkills: {
    sectionTitle: string;
    items: KeyBindUiItem<GamepadButtonBindSlot>[];
  };
}

const getKeyboardBindUiSchema = (
  movementMode: MovementMode,
  showAbilities: boolean,
): KeyboardBindUiSchema => {
  const isStandardMode = movementMode === 'standard';
  return {
    movementControl: {
      sectionTitle: '移動控制',
      items: [
        { slot: 'up', label: isStandardMode ? '前進' : '向前走', type: 'keyBindButton' },
        { slot: 'down', label: isStandardMode ? '後退' : '向後走', type: 'keyBindButton' },
        { slot: 'left', label: isStandardMode ? '左轉' : '向左走', type: 'keyBindButton' },
        { slot: 'right', label: isStandardMode ? '右轉' : '向右走', type: 'keyBindButton' },
        { slot: 'upLeft', label: isStandardMode ? '左平移' : '向左前走', type: 'keyBindButton' },
        { slot: 'upRight', label: isStandardMode ? '右平移' : '向右前走', type: 'keyBindButton' },
        { slot: 'jump', label: '跳躍', isReadOnly: true, type: 'keyBindButton' },
        { slot: 'sprint', label: '疾跑', type: 'keyBindButton' },
        { slot: 'armLength', label: '防擊退', type: 'keyBindButton' },
      ],
    },
    combatSkills: {
      sectionTitle: '戰鬥技能',
      items: (
        [
          { slot: 'skill1', label: '技能1', type: 'keyBindButton' },
          { slot: 'skill2', label: '技能2', type: 'keyBindButton' },
          { slot: 'skill3', label: '技能3', type: 'keyBindButton' },
          { slot: 'skill4', label: '技能4', type: 'keyBindButton' },
          { slot: 'ability1', label: '能力技1', type: 'keyBindButton' },
          { slot: 'ability2', label: '能力技2', type: 'keyBindButton' },
        ] as const
      ).filter(item =>
        showAbilities ? true : item.slot !== 'ability1' && item.slot !== 'ability2',
      ),
    },
  };
};

const getGamepadBindUiSchema = (showAbilities: boolean): GamepadBindUiSchema => {
  return {
    movementControl: {
      sectionTitle: '移動控制',
      items: [
        {
          slot: 'southPawSticks',
          label: '左手模式(RS/LS對調)',
          type: 'switchButton',
          options: [
            { label: 'ON', value: true },
            { label: 'OFF', value: false },
          ],
          selectedValue: false,
        },
        { slot: 'jump', label: '跳躍', type: 'keyBindButton' },
        { slot: 'sprint', label: '疾跑', type: 'keyBindButton' },
        { slot: 'armLength', label: '防擊退', type: 'keyBindButton' },
      ],
    },
    combatSkills: {
      sectionTitle: '戰鬥技能',
      items: (
        [
          { slot: 'skill1', label: '技能1', type: 'keyBindButton' },
          { slot: 'skill2', label: '技能2', type: 'keyBindButton' },
          { slot: 'skill3', label: '技能3', type: 'keyBindButton' },
          { slot: 'skill4', label: '技能4', type: 'keyBindButton' },
          { slot: 'ability1', label: '能力技1', type: 'keyBindButton' },
          { slot: 'ability2', label: '能力技2', type: 'keyBindButton' },
        ] as const
      ).filter(item =>
        showAbilities ? true : item.slot !== 'ability1' && item.slot !== 'ability2',
      ),
    },
  };
};

export type DetailConfigProps = {
  isOpen: boolean;
  inputDevice: InputDevice;
  onClose: () => void;
};

const DetailConfig = ({ isOpen, inputDevice, onClose }: DetailConfigProps) => {
  const movementMode = useGameStore(state => state.movementMode);
  const setMovementMode = useGameStore(state => state.setMovementMode);
  const disableCameraPivot = useGameStore(state => state.disableCameraPivot);
  const setDisableCameraPivot = useGameStore(state => state.setDisableCameraPivot);
  const gameMode = useGameStore(state => state.gameMode);
  const showAbilities = gameMode === 'advanced';
  const cameraTilt = useGameStore(state => state.cameraTilt);
  const setCameraTilt = useGameStore(state => state.setCameraTilt);
  const audioVolume = useGameStore(state => state.audioVolume);
  const setAudioVolume = useGameStore(state => state.setAudioVolume);
  const gamepadTriggerMode = useGameStore(state => state.gamepadTriggerMode);
  const setGamepadTriggerMode = useGameStore(state => state.setGamepadTriggerMode);

  const {
    startKeyboardListening,
    startGamepadButtonListening,
    stopListening,
    switchGamepadToggle,
    keyboardListeningSlot,
    gamepadButtonListeningSlot,
    keyboardBindLabelMap,
    gamepadButtonBindLabelMap,
    gamepadToggleBindMap,
  } = useKeyBindConfig();

  const keyboardBindUiSchema = useMemo(
    () => getKeyboardBindUiSchema(movementMode, showAbilities),
    [movementMode, showAbilities],
  );
  const gamepadBindUiSchema = useMemo(() => getGamepadBindUiSchema(showAbilities), [showAbilities]);

  const handleTriggerModeChange = useCallback(
    (value: GamepadTriggerMode) => {
      setGamepadTriggerMode(value);
      stopListening();
    },
    [setGamepadTriggerMode, stopListening],
  );

  useEffect(() => {
    if (!isOpen) {
      stopListening();
    }
  }, [isOpen, stopListening]);

  useEffect(() => {
    return () => stopListening();
  }, [stopListening]);

  return (
    <div className={clsx(styles.detailConfig, isOpen && styles.isOpen)}>
      <CloseButton onClick={onClose} className={styles.closeButton} />
      <h2 className={styles.title}>{inputDevice === 'keyboard' ? '鍵鼠' : '手把'}詳細設定</h2>
      <div className={styles.twoColumn}>
        <label>移動模式</label>
        <SwitchButton
          options={[
            { label: '標準 (角色基準)', value: 'standard' },
            { label: '傳統 (相機基準)', value: 'legacy' },
          ]}
          selectedValue={movementMode}
          onChange={setMovementMode}
          narrow
        />
      </div>
      <div className={clsx(styles.twoColumn, movementMode === 'standard' && styles.disabled)}>
        <label>固定視角修正</label>
        <SwitchButton
          options={[
            { label: 'ON', value: true },
            { label: 'OFF', value: false },
          ]}
          selectedValue={disableCameraPivot}
          onChange={setDisableCameraPivot}
          narrow
          disabled={movementMode === 'standard'}
        />
      </div>
      <div className={styles.keyBindSection}>
        {inputDevice === 'keyboard' ? (
          <div id="keyboardSettings">
            <h4 className={styles.keyBindSectionTitle}>
              {keyboardBindUiSchema.movementControl.sectionTitle}
            </h4>
            {keyboardBindUiSchema.movementControl.items.map(item => (
              <KeyBindButton
                key={item.slot}
                label={item.label}
                bindSlot={item.slot}
                isReadOnly={item.isReadOnly}
                bindDisplay={(item.slot && keyboardBindLabelMap[item.slot]) || ''}
                startPollingKey={startKeyboardListening}
                isPolling={keyboardListeningSlot === item.slot}
              />
            ))}
            <h4 className={styles.keyBindSectionTitle}>
              {keyboardBindUiSchema.combatSkills.sectionTitle}
            </h4>
            {keyboardBindUiSchema.combatSkills.items.map(item => (
              <KeyBindButton
                key={item.slot}
                label={item.label}
                bindSlot={item.slot}
                bindDisplay={keyboardBindLabelMap[item.slot]}
                startPollingKey={startKeyboardListening}
                isPolling={keyboardListeningSlot === item.slot}
              />
            ))}
          </div>
        ) : (
          <div id="gamepadSettings">
            <div className={styles.twoColumn}>
              <label>板機模式</label>
              <SwitchButton
                options={[
                  { label: '按住', value: 'hold' },
                  { label: '單次點擊', value: 'oneClick' },
                  { label: '混合', value: 'both' },
                ]}
                selectedValue={gamepadTriggerMode}
                onChange={handleTriggerModeChange}
                narrow
              />
            </div>
            <h4 className={styles.keyBindSectionTitle}>
              {gamepadBindUiSchema.movementControl.sectionTitle}
            </h4>
            {gamepadBindUiSchema.movementControl.items.map(item =>
              item.type === 'keyBindButton' ? (
                <KeyBindButton
                  key={item.slot}
                  label={item.label}
                  bindSlot={item.slot as GamepadButtonBindSlot}
                  isReadOnly={item.isReadOnly}
                  bindDisplay={gamepadButtonBindLabelMap[item.slot as GamepadButtonBindSlot]}
                  startPollingKey={startGamepadButtonListening}
                  isPolling={gamepadButtonListeningSlot === item.slot}
                />
              ) : (
                <div className={styles.twoColumn} key={item.slot}>
                  <label>{item.label}</label>
                  <SwitchButton
                    options={item.options}
                    selectedValue={gamepadToggleBindMap[item.slot]}
                    slotName={item.slot}
                    onChange={switchGamepadToggle}
                    narrow
                  />
                </div>
              ),
            )}
            <h4 className={styles.keyBindSectionTitle}>
              {gamepadBindUiSchema.combatSkills.sectionTitle}
            </h4>
            {gamepadBindUiSchema.combatSkills.items.map(item => (
              <KeyBindButton
                key={item.slot}
                label={item.label}
                bindSlot={item.slot}
                isReadOnly={item.isReadOnly}
                bindDisplay={gamepadButtonBindLabelMap[item.slot]}
                startPollingKey={startGamepadButtonListening}
                isPolling={gamepadButtonListeningSlot === item.slot}
              />
            ))}
          </div>
        )}
      </div>
      <div className={styles.sliderSection}>
        <div className={styles.sliderRow}>
          <Slider
            label="相機高度"
            min={CAMERA_TILT_MIN}
            max={CAMERA_TILT_MAX}
            value={cameraTilt}
            onChange={setCameraTilt}
          />
        </div>
        <div className={styles.sliderRow}>
          <Slider
            label="音量"
            min={MIN_AUDIO_VOLUME}
            max={MAX_AUDIO_VOLUME}
            value={audioVolume}
            onChange={setAudioVolume}
          />
        </div>
      </div>
    </div>
  );
};

export default DetailConfig;
