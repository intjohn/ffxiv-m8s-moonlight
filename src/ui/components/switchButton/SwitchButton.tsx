import { useMemo } from 'react';
import clsx from 'clsx';
import styles from './SwitchButton.module.css';

interface BaseProps<T> {
  options: {
    label: string;
    value: T;
  }[];
  selectedValue: T;
  className?: string;
  narrow?: boolean;
  disabled?: boolean;
}

type LinkedProps<T, S extends string> =
  | {
      slotName: S;
      onChange: (value: T, name: S) => void;
    }
  | {
      slotName?: undefined;
      onChange: (value: T) => void;
    };

type SwitchButtonProps<T, S extends string> = BaseProps<T> & LinkedProps<T, S>;

const SwitchButton = <T, S extends string>({
  options,
  selectedValue,
  onChange,
  className,
  slotName,
  narrow = false,
  disabled = false,
}: SwitchButtonProps<T, S>) => {
  const enrichedOptions = useMemo(() => {
    return options.map(option => ({
      ...option,
      onClick: () => {
        if (slotName !== undefined) {
          onChange(option.value, slotName);
        } else {
          (onChange as (value: T) => void)(option.value);
        }
      },
    }));
  }, [options, slotName, onChange]);

  return (
    <div className={clsx(styles.wrapper, className, disabled && styles.disabled)}>
      {enrichedOptions.map(option => (
        <button
          key={option.label}
          type="button"
          className={clsx(
            styles.option,
            selectedValue === option.value && styles.selected,
            narrow && styles.narrow,
          )}
          onClick={option.onClick}
          disabled={disabled}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};

export default SwitchButton;
