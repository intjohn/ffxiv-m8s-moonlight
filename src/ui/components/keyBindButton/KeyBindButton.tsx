import { useCallback } from 'react';
import styles from './KeyBindButton.module.css';

export type KeyBindButtonProps<T extends string> = {
  label: string;
  bindSlot: T | null;
  isReadOnly?: boolean;
  bindDisplay?: string;
  startPollingKey?: (bindSlot: T) => void;
  isPolling?: boolean;
};

const KeyBindButton = <T extends string>({
  label,
  bindSlot,
  isReadOnly = false,
  bindDisplay = '',
  startPollingKey = () => {},
  isPolling = false,
}: KeyBindButtonProps<T>) => {
  const handleButtonClick = useCallback(() => {
    if (!isReadOnly && bindSlot) {
      startPollingKey(bindSlot);
    }
  }, [isReadOnly, bindSlot, startPollingKey]);

  return (
    <div className={styles.keyBindButtonWrapper}>
      <label className={styles.keyBindButtonLabel}>{label}</label>
      <button type="button" className={styles.keyBindButton} onClick={handleButtonClick} disabled={isReadOnly}>
        {isPolling ? '按壓按鍵...' : bindDisplay}
      </button>
    </div>
  );
};

export default KeyBindButton;
