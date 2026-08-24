import CrossBar from './CrossBar';
import HotBar from './HotBar';
import styles from './ActionBar.module.css';
import { useGameStore } from '@/store/gameStore';

export interface ActionBarProps {
  disabled: boolean;
}

const ActionBar = ({ disabled }: ActionBarProps) => {
  const inputDevice = useGameStore(state => state.inputDevice);

  const actionBarDisabled = disabled || useGameStore.getState().playerDown;

  return (
    <div className={styles.actionBar}>
      {inputDevice === 'gamepad' ? (
        <CrossBar disabled={actionBarDisabled} />
      ) : (
        <HotBar disabled={actionBarDisabled} />
      )}
    </div>
  );
};

export default ActionBar;
