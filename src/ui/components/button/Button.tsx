import clsx from 'clsx';
import styles from './Button.module.css';

interface ButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  onMouseEnter?: () => void;
  className?: string;
}

const Button = ({ children, onClick, onMouseEnter, className }: ButtonProps) => {
  return (
    <button
      className={clsx(className, styles.button)}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
    >
      {children}
    </button>
  );
};

export default Button;
