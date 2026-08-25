import { useGameStore } from '@/store/gameStore';
import styles from './FpsMeter.module.css';

const FpsMeter = () => {
  const logicFps = useGameStore(state => state.logicFps);
  const renderFps = useGameStore(state => state.renderFps);
  return (
    <div className={styles.fpsMeter}>
      FPS: {logicFps} / {renderFps}
    </div>
  );
};

export default FpsMeter;
