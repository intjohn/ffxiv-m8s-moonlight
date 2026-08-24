import { useState, useCallback } from 'react';
import SpreadHint from './SpreadHint';
import SwitchButton from '../switchButton/SwitchButton';
import styles from './StartMenu.module.css';
import Button from '../button/Button';
import { type PartyRoleName } from '@/party/partyRole';
import GearButton from '../button/GearButton';
import DetailConfig from './DetailConfig';
import { useGameStore } from '@/store/gameStore';
import MechanismConfig from './MechanismConfig';
import { prefetchGameChunks } from '@/gameChunks';

const KEYBOARD_HINT = (
  <>
    鍵盤 — 移動、技能 &nbsp;|&nbsp; 滑鼠 — 視角、縮放
    <br />
    空白鍵 — 跳躍
  </>
);

const GAMEPAD_HINT = (
  <>
    LS — 移動 &nbsp;|&nbsp; RS — 視角 <br />
    LB+RS — 縮放 &nbsp;|&nbsp; Face / D-pad — 技能、跳躍
  </>
);

const NORMAL_HINT = (
  <>
    只有GCD技能的連擊
    <br />
    S1 → S2 → S3 → S4
  </>
);

const TRAINING_HINT = (
  <>
    GCD技能和oGCD能力技的組合連擊
    <br />
    S1 → S2 → <span className={styles.hintAbility}>a1</span> → S3 →{' '}
    <span className={styles.hintAbility}>a1</span> → <span className={styles.hintAbility}>a2</span>{' '}
    → S4 → <span className={styles.hintAbility}>a2</span> →{' '}
    <span className={styles.hintAbility}>a1</span>
  </>
);

const TH_GROUP = ['MT', 'H1', 'ST', 'H2'] as const satisfies [
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
];
const DPS_GROUP = ['D3', 'D1', 'D2', 'D4'] as const satisfies [
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
];

const StartMenu = () => {
  const inputDevice = useGameStore(state => state.inputDevice);
  const setInputDevice = useGameStore(state => state.setInputDevice);
  const gameMode = useGameStore(state => state.gameMode);
  const setGameMode = useGameStore(state => state.setGameMode);
  const playerRole = useGameStore(state => state.playerRole);
  const setPlayerRole = useGameStore(state => state.setPlayerRole);
  const [showDetailConfig, setShowDetailConfig] = useState(false);
  const [showMechanismConfig, setShowMechanismConfig] = useState(false);
  const setGameState = useGameStore(state => state.setGameState);
  const startGame = useCallback(() => {
    setGameState('loading');
  }, [setGameState]);

  const flipShowDetailConfig = useCallback(() => {
    setShowDetailConfig(prev => !prev);
  }, [setShowDetailConfig]);

  const flipShowMechanismConfig = useCallback(() => {
    setShowMechanismConfig(prev => !prev);
  }, [setShowMechanismConfig]);

  return (
    <div className={styles.startMenu}>
      <DetailConfig
        isOpen={showDetailConfig}
        inputDevice={inputDevice}
        onClose={flipShowDetailConfig}
      />
      <MechanismConfig isOpen={showMechanismConfig} onClose={flipShowMechanismConfig} />
      <div className={styles.startMenuContent}>
        <h1 className={styles.title}>M8S「幻狼招來」模擬器</h1>
        <h4 className={styles.subtitle}>— 閃躲的同時打出技能連段 —</h4>
        <div className={styles.inputDeviceRow}>
          <SwitchButton
            options={[
              { label: '鍵鼠 Keyboard/Mouse', value: 'keyboard' },
              { label: '手把 Gamepad', value: 'gamepad' },
            ]}
            selectedValue={inputDevice}
            onChange={setInputDevice}
          />
          <GearButton onClick={flipShowDetailConfig} className={styles.gearButton} />
        </div>
        <div className={styles.controlHint}>
          {inputDevice === 'keyboard' ? KEYBOARD_HINT : GAMEPAD_HINT}
        </div>
        <SwitchButton
          options={[
            { label: '一般連擊', value: 'normal' },
            { label: '進階連擊', value: 'advanced' },
          ]}
          selectedValue={gameMode}
          onChange={setGameMode}
        />
        <div className={styles.gameModeHint}>
          {gameMode === 'normal' ? NORMAL_HINT : TRAINING_HINT}
        </div>
        <div className={styles.roleSelectTitle}>
          選擇團隊角色
          <GearButton onClick={flipShowMechanismConfig} className={styles.gearButton} />
        </div>
        <SwitchButton
          options={
            [
              { label: 'MT', value: 'MT' },
              { label: 'ST', value: 'ST' },
              { label: 'H1', value: 'H1' },
              { label: 'H2', value: 'H2' },
              { label: 'D1', value: 'D1' },
              { label: 'D2', value: 'D2' },
              { label: 'D3', value: 'D3' },
              { label: 'D4', value: 'D4' },
            ] satisfies { label: string; value: PartyRoleName }[]
          }
          selectedValue={playerRole}
          onChange={setPlayerRole}
        />
        <div className={styles.stratageHintWrapper}>
          <SpreadHint
            labels={
              (TH_GROUP as readonly PartyRoleName[]).includes(playerRole) ? TH_GROUP : DPS_GROUP
            }
            playerRole={playerRole}
          />
        </div>
        <hr className={styles.divider} />
        <div className={styles.startButtonRow}>
          <Button
            onClick={startGame}
            onMouseEnter={prefetchGameChunks}
            className={styles.startButton}
          >
            開始遊戲
          </Button>
        </div>
      </div>
    </div>
  );
};

export default StartMenu;
