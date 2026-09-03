import styles from './Scoreboard.module.css';
import { useScoreStore } from '@/store/scoreStore';
import { useGameStore } from '@/store/gameStore';
import type { Fault } from '@/mechanisms/beckonMoonlight/faults';
import Button from '../button/Button';
import { useCallback } from 'react';

function getFaultRow(fault: Fault) {
  switch (fault.type) {
    case 'cleave':
      return (
        <div className={styles.faultItem} key={fault.id}>
          被第{fault.wave}發半場攻擊擊中.
        </div>
      );
    case 'murderer':
      return (
        <div className={styles.faultItem} key={fault.id}>
          在第{fault.wave}波點名範圍攻擊中，波及到隊友{fault.targets.join('、')}.
        </div>
      );
    case 'victim':
      return (
        <div className={styles.faultItem} key={fault.id}>
          在第{fault.wave}波點名範圍攻擊中，捲入隊友{fault.sources.join('、')}的範圍攻擊中.
        </div>
      );
    case 'stack':
      return (
        <div className={styles.faultItem} key={fault.id}>
          在第{fault.wave}波分攤攻擊中，未確實分攤傷害.
        </div>
      );
  }
}

function getPerfectRow() {
  return (
    <div className={styles.perfectRow}>
      PERFECT!
      <br />
      零失誤、流暢的輸出！你是個老手！
    </div>
  );
}

function getExcellentRow() {
  return (
    <div className={styles.excellentRow}>
      EXCELLENT!
      <br />
      無失誤！你已經準備好了！
    </div>
  );
}

function getNoFaultRow(comboBreak: number, score: number) {
  const isPerfect = comboBreak === 0 && score >= 100;
  return isPerfect ? getPerfectRow() : getExcellentRow();
}

const Scoreboard = () => {
  const score = useScoreStore(state => state.score);
  const comboBreak = useScoreStore(state => state.comboBreak);
  const survived = useGameStore(state => !state.playerDown);
  const faults = useScoreStore(state => state.faults);

  const restartGame = useCallback(() => {
    useGameStore.getState().setGameState('menu');
  }, []);

  return (
    <div className={styles.scoreboard}>
      <div className={styles.resultTitle}>Summary</div>
      <div className={styles.resultRow}>
        <span className={styles.resultLabel}>得分</span>
        <span className={styles.resultValue}>{score}</span>
      </div>
      <div className={styles.resultRow}>
        <span className={styles.resultLabel}>連擊中斷次數</span>
        <span className={styles.resultValue}>{comboBreak}</span>
      </div>
      <div className={styles.resultRow}>
        <span className={styles.resultLabel}>存活狀態</span>
        <span className={styles.resultValue}>{survived ? '存活' : '擊倒'}</span>
      </div>
      <div className={styles.resultFaults}>
        <div className={styles.resultFaultsTitle}>表現點評</div>
        {faults.length > 0
          ? faults.map(fault => getFaultRow(fault))
          : getNoFaultRow(comboBreak, score)}
      </div>
      <div className={styles.restartButtonRow}>
        <Button onClick={restartGame}>重新開始</Button>
      </div>
    </div>
  );
};

export default Scoreboard;
