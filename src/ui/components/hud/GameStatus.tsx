import { useCallback, useRef } from 'react';
import { gameEventSystem } from '@/events/gameEventSystem';
import { useScoreStore } from '@/store/scoreStore';

import styles from './GameStatus.module.css';
import { CounterAnimationScoreEvent } from '@/events/gameEvents';

const GameStatus = () => {
  const scoreRef = useRef<HTMLElement>(null);

  const skillCast = useScoreStore(state => state.skillsCast);
  const comboBreak = useScoreStore(state => state.comboBreak);

  const handleStatusMount = useCallback((statusNode: HTMLElement | null) => {
    if (statusNode) {
      return gameEventSystem.on('counterAnimationScore', (event: CounterAnimationScoreEvent) => {
        if (scoreRef.current) {
          scoreRef.current.textContent = event.score.toString();
        }
      });
    }
  }, []);

  return (
    <div className={styles.gameStatus} ref={handleStatusMount}>
      <div className={styles.row}>
        分數：<span ref={scoreRef}>0</span>
      </div>
      <div className={styles.row}>
        施放技能：<span>{skillCast}</span>
      </div>
      <div className={styles.row}>
        連擊中斷：<span>{comboBreak}</span>
      </div>
    </div>
  );
};

export default GameStatus;
