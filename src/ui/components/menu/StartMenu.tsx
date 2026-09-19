import { useState, useCallback, useRef } from 'react';
import clsx from 'clsx';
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
import { getTimelineName, M8S_TIMELINES, type M8sTimeline } from '@/mechanisms/m8sTimeline';
import MillennialDecayHint from '../hints/MillennialDecayHint';
import { type SpreadStrategy } from '@/mechanisms/beckonMoonlight/npcStrategy';
import { type MillennialDecayStrategy } from '@/mechanisms/millennialDecay/strategies';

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

function getSimulatorTitle(timeline: M8sTimeline) {
  return `M8S「${getTimelineName(timeline)}」模擬器`;
}

function toDecayStrategy(spreadStrategy: SpreadStrategy): MillennialDecayStrategy {
  return spreadStrategy === 'Game8' ? 'game8' : 'mmw';
}

const StartMenu = () => {
  const inputDevice = useGameStore(state => state.inputDevice);
  const setInputDevice = useGameStore(state => state.setInputDevice);
  const gameMode = useGameStore(state => state.gameMode);
  const setGameMode = useGameStore(state => state.setGameMode);
  const spreadStrategy = useGameStore(state => state.spreadStrategy);
  const playerRole = useGameStore(state => state.playerRole);
  const setPlayerRole = useGameStore(state => state.setPlayerRole);
  const [showDetailConfig, setShowDetailConfig] = useState(false);
  const [showMechanismConfig, setShowMechanismConfig] = useState(false);
  const setGameState = useGameStore(state => state.setGameState);
  const timeline = useGameStore(state => state.timeline);
  const setTimeline = useGameStore(state => state.setTimeline);
  const [outgoingTimeline, setOutgoingTimeline] = useState<M8sTimeline | null>(null);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('left');
  const isSlidingRef = useRef(false);

  const switchTimeline = useCallback(
    (direction: 'left' | 'right') => {
      if (isSlidingRef.current) {
        return;
      }
      const current = useGameStore.getState().timeline;
      const index = M8S_TIMELINES.indexOf(current);
      const delta = direction === 'left' ? -1 : 1;
      const next = M8S_TIMELINES[(index + delta + M8S_TIMELINES.length) % M8S_TIMELINES.length];
      if (next === current) {
        return;
      }
      isSlidingRef.current = true;
      setOutgoingTimeline(current);
      setSlideDirection(direction);
      setTimeline(next);
    },
    [setTimeline],
  );

  const handleSlideEnd = useCallback(() => {
    isSlidingRef.current = false;
    setOutgoingTimeline(null);
  }, []);

  const renderHint = (hintTimeline: M8sTimeline) => {
    if (hintTimeline === 'Moonlight') {
      return <SpreadHint spreadStrategy={spreadStrategy} playerRole={playerRole} />;
    }
    return (
      <MillennialDecayHint playerRole={playerRole} strategy={toDecayStrategy(spreadStrategy)} />
    );
  };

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
        <div className={styles.titleRow}>
          <button
            type="button"
            className={styles.titleArrow}
            aria-label="上一個機制"
            onClick={() => switchTimeline('left')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
            </svg>
          </button>
          <div className={styles.titleViewport}>
            {outgoingTimeline && (
              <h1
                className={clsx(
                  styles.title,
                  styles.titleSliding,
                  slideDirection === 'left' ? styles.slideOutLeft : styles.slideOutRight,
                )}
              >
                {getSimulatorTitle(outgoingTimeline)}
              </h1>
            )}
            <h1
              className={clsx(
                styles.title,
                outgoingTimeline && styles.titleSliding,
                outgoingTimeline &&
                  (slideDirection === 'left' ? styles.slideInRight : styles.slideInLeft),
              )}
              onAnimationEnd={outgoingTimeline ? handleSlideEnd : undefined}
            >
              {getSimulatorTitle(timeline)}
            </h1>
          </div>
          <button
            type="button"
            className={styles.titleArrow}
            aria-label="下一個機制"
            onClick={() => switchTimeline('right')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
            </svg>
          </button>
        </div>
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
          選擇團隊角色 ({spreadStrategy})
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
          <div className={styles.hintViewport}>
            {outgoingTimeline && (
              <div
                className={clsx(
                  styles.hintSlide,
                  styles.hintOutgoing,
                  slideDirection === 'left' ? styles.slideOutLeft : styles.slideOutRight,
                )}
              >
                {renderHint(outgoingTimeline)}
              </div>
            )}
            <div
              className={clsx(
                styles.hintSlide,
                outgoingTimeline &&
                  (slideDirection === 'left' ? styles.slideInRight : styles.slideInLeft),
              )}
            >
              {renderHint(timeline)}
            </div>
          </div>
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
