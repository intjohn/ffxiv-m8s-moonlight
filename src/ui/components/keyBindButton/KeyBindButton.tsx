import { useCallback } from 'react';
import styles from './KeyBindButton.module.css';
import { useControlStore } from '@/store/controlStore';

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

  const gamepadTriggerState = useControlStore(state => state.gamepadTriggerState);
  const pollingText = gamepadTriggerState ? `${gamepadTriggerState}....` : '按壓按鍵....';

  return (
    <div className={styles.keyBindButtonWrapper}>
      <label className={styles.keyBindButtonLabel}>{label}</label>
      <button
        type="button"
        className={styles.keyBindButton}
        onClick={handleButtonClick}
        disabled={isReadOnly}
      >
        {isPolling ? pollingText : bindDisplay}
      </button>
    </div>
  );
};

export default KeyBindButton;
