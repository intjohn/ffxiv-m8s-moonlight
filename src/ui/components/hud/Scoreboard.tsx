import styles from './Scoreboard.module.css';
import { useScoreStore } from '@/store/scoreStore';
import { useGameStore } from '@/store/gameStore';
import { faultManager } from '@/faults/faultManager';
import Button from '../button/Button';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
  const score = useScoreStore(state => state.score);
  const comboBreak = useScoreStore(state => state.comboBreak);
  const survived = useGameStore(state => !state.playerDown);

  const restartGame = useCallback(() => {
    useGameStore.getState().setGameState('menu');
  }, []);

  const parsedFaults = useMemo(() => faultManager.getParsedFaults(t), [t]);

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
        {parsedFaults.length > 0
          ? parsedFaults.map(({ text, ts, index }) => (
              <div className={styles.faultItem} key={`${ts}-${index}`}>
                {text}
              </div>
            ))
          : getNoFaultRow(comboBreak, score)}
      </div>
      <div className={styles.restartButtonRow}>
        <Button onClick={restartGame}>重新開始</Button>
      </div>
    </div>
  );
};

export default Scoreboard;
