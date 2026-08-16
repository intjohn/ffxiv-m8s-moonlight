import { useGameStore } from '@/store/gameStore.ts';
import { clsx } from 'clsx';
import styles from './Countdown.module.css';

const Countdown = () => {
  const countdown = useGameStore(state => state.countdown);
  return <div className={clsx(styles.countdown, countdown === 0 && styles.hide)}>{countdown}</div>;
};

export default Countdown;
