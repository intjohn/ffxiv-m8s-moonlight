import { useCallback, useRef, memo, RefObject } from 'react';
import { useSkillStore } from '@/store/skillStore.ts';
import clsx from 'clsx';
import styles from './BarButton.module.css';
import { AttackAction } from '@/skills/actions.ts';

export interface BarButtonHandle {
  setGcdProgress: (progress: number) => void;
  setHighlight: (highlight: boolean) => void;
  setReady: (ready: boolean) => void;
  setPressed: () => void;
}

const COMBO_DASH_OUTLINE_COLOR = '#ed632c';
const COMBO_DASH_FILL_COLOR = '#edcd2c';

const ComboOverlay = memo(({ ref, highlighted = false }: { ref: RefObject<SVGSVGElement | null>, highlighted?: boolean }) => (
  <svg width="100%" height="100%" className={clsx(styles.animatedBorder, highlighted && styles.active)} ref={ref}>
    <rect className={styles.borderOuter} fill="none" rx="10" stroke={COMBO_DASH_OUTLINE_COLOR} strokeWidth="9" />
    <rect className={styles.borderInner} fill="none" rx="10" stroke={COMBO_DASH_FILL_COLOR} strokeWidth="7" />
  </svg>
));

export interface BarButtonProps {
  actionId: string;
  keyBase?: string;
  keyMod?: string;
  label?: string;
  isSmall?: boolean;
  disabled?: boolean;
  ready?: boolean;
  onMouseDown?: (actionId: string) => void;
  onButtonMount?: (handle: BarButtonHandle | null) => void;
};

const FLASH_DURATION = 100;
const flashButton = (buttonNode: HTMLButtonElement | null) => {
  if (buttonNode) {
    buttonNode.classList.toggle(styles.pressed, true);
    setTimeout(() => {
      buttonNode.classList.toggle(styles.pressed, false);
    }, FLASH_DURATION);
  }
}

const BarButton = ({
  actionId,
  keyBase,
  keyMod,
  label,
  isSmall = false,
  disabled = false,
  ready: initialReady = true,
  onMouseDown = () => {},
  onButtonMount = () => {},
}: BarButtonProps) => {
  const buttonClasses = clsx(
    styles.actionButton,
    isSmall && styles.small,
  );

  const handleMouseDown = useCallback(() => {
    if (actionId) {
      onMouseDown(actionId);
      flashButton(buttonRef.current);
    }
  }, [onMouseDown, actionId]);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const gcdOverlayRef = useRef<HTMLDivElement>(null);
  const flashOverlayRef = useRef<HTMLDivElement>(null);
  const comboOverlayRef = useRef<SVGSVGElement>(null);
  const readyRef = useRef<boolean>(initialReady);

  const highlighted = 
    (actionId.startsWith('ability') && useSkillStore(state => state.abilitiesHighlighted.includes(actionId as AttackAction))) ||
    (actionId.startsWith('skill') && useSkillStore(state => state.nextCombo.includes(actionId as AttackAction)));
  const ready = actionId.startsWith('skill') || useSkillStore(state => state.abilitiesReady.includes(actionId as AttackAction));
  
  const handleButtonMount = useCallback((buttonNode: HTMLButtonElement | null) => {
    buttonRef.current = buttonNode;
    if (buttonNode) {
      onButtonMount({
        setGcdProgress: (progress: number) => {
          gcdOverlayRef.current?.style.setProperty('--gcd-progress', String(progress));
          gcdOverlayRef.current?.classList.toggle(styles.active, progress > 0);
        },
        setHighlight: (highlight: boolean) => {
          if (highlight) {
            comboOverlayRef.current?.classList.toggle(styles.active, true);
          } else {
            comboOverlayRef.current?.classList.toggle(styles.active, false);
          }
        },
        setReady: (ready: boolean) => {
          buttonNode.classList.toggle(styles.notReady, !ready);
        },
        setPressed: () => {
          flashButton(buttonNode);
        },
      });
    } else {
      onButtonMount(null);
    }
  }, [onButtonMount, actionId]);

  return (
    <button
      type="button"
      disabled={disabled || !actionId}
      className={clsx(buttonClasses, (!readyRef.current && !ready) && styles.notReady)}
      data-action-id={actionId}
      onMouseDown={handleMouseDown}
      ref={handleButtonMount}
    >
      <div className={styles.buttonFace}>
        <div className={styles.keyHint}>
          {keyMod ? <span className={styles.keyMod}>{keyMod}</span> : null}
          <span className={styles.keyBase}>{keyBase}</span>
        </div>
        <div className={styles.buttonLabel}>{label}</div>
      </div>
      <div className={styles.gcdOverlay} ref={gcdOverlayRef}></div>
      <div className={styles.flashOverlay} ref={flashOverlayRef}></div>
      <ComboOverlay ref={comboOverlayRef} highlighted={highlighted} />
    </button>
  );
};

export default BarButton;
