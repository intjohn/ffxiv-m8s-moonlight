import { useId } from 'react';
import clsx from 'clsx';
import styles from './Slider.module.css';

type SliderProps = {
  label?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  className?: string;
  disabled?: boolean;
};

const Slider = ({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  className,
  disabled = false,
}: SliderProps) => {
  const inputId = useId();
  const progress = max === min ? 0 : ((value - min) / (max - min)) * 100;

  return (
    <div className={clsx(styles.wrapper, className)}>
      {label !== undefined && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        type="range"
        className={styles.input}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ '--progress': `${progress}%` } as React.CSSProperties}
      />
      <div className={styles.value}>{value}</div>
    </div>
  );
};

export default Slider;
