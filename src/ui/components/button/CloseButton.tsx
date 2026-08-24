import clsx from 'clsx';
import styles from './CloseButton.module.css';

export type CloseButtonProps = {
  onClick: () => void;
  className?: string;
};

const CloseButton = ({ onClick, className }: CloseButtonProps) => {
  return (
    <button className={clsx(styles.closeButton, className)} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
      </svg>
    </button>
  );
};

export default CloseButton;
