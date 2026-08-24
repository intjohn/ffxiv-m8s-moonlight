import CloseButton from '../button/CloseButton';
import clsx from 'clsx';
import styles from './MechanismConfig.module.css';
import SwitchButton from '../switchButton/SwitchButton';
import { useGameStore } from '@/store/gameStore';

export type MechanismConfigProps = {
  isOpen: boolean;
  onClose: () => void;
};

const MechanismConfig = ({ isOpen, onClose }: MechanismConfigProps) => {
  const forceSecondPatch = useGameStore(state => state.forceSecondPatch);
  const setForceSecondPatch = useGameStore(state => state.setForceSecondPatch);

  return (
    <div className={clsx(styles.mechanismConfig, isOpen && styles.isOpen)}>
      <CloseButton onClick={onClose} className={styles.closeButton} />
      <h2 className={styles.title}>機制設定</h2>
      <div className={styles.twoColumn}>
        <label>練習第二波分散</label>
        <SwitchButton
          options={[
            { label: 'ON', value: true },
            { label: 'OFF (隨機)', value: false },
          ]}
          selectedValue={forceSecondPatch}
          onChange={setForceSecondPatch}
          narrow
        />
      </div>
    </div>
  );
};

export default MechanismConfig;
