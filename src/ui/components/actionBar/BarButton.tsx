import { useCallback, useRef, memo, RefObject, useEffect } from 'react';
import { useSkillStore } from '@/store/skillStore.ts';
import clsx from 'clsx';
import styles from './BarButton.module.css';
import { type AllAction } from '@/skills/actions.ts';
import { getSkillSystem } from '@/skills/skillSystem';
import { type ActionPressedEvent } from '@/events/gameEvents';
import { gameEventSystem } from '@/events/gameEventSystem';
import { useControlStore } from '@/store/controlStore';

const COMBO_DASH_OUTLINE_COLOR = '#ed632c';
const COMBO_DASH_FILL_COLOR = '#edcd2c';

const ComboOverlay = memo(
  ({
    ref,
    highlighted = false,
  }: {
    ref: RefObject<SVGSVGElement | null>;
    highlighted?: boolean;
  }) => (
    <svg
      width="100%"
      height="100%"
      className={clsx(styles.animatedBorder, highlighted && styles.active)}
      ref={ref}
    >
      <rect
        className={styles.borderOuter}
        fill="none"
        rx="10"
        stroke={COMBO_DASH_OUTLINE_COLOR}
        strokeWidth="9"
      />
      <rect
        className={styles.borderInner}
        fill="none"
        rx="10"
        stroke={COMBO_DASH_FILL_COLOR}
        strokeWidth="7"
      />
    </svg>
  ),
);

export interface BarButtonProps {
  actionId: string;
  keyBase?: string;
  keyMod?: string;
  label?: string;
  isSmall?: boolean;
  disabled?: boolean;
  ready?: boolean;
  onMouseDown?: (actionId: string) => void;
}

const FLASH_DURATION = 100;
const flashButton = (buttonNode: HTMLButtonElement | null) => {
  if (buttonNode) {
    buttonNode.classList.toggle(styles.pressed, true);
    setTimeout(() => {
      buttonNode.classList.toggle(styles.pressed, false);
    }, FLASH_DURATION);
  }
};

const BarButton = ({
  actionId,
  keyBase,
  keyMod,
  label,
  isSmall = false,
  disabled = false,
  ready: initialReady = true,
  onMouseDown = () => {},
}: BarButtonProps) => {
  const buttonClasses = clsx(styles.actionButton, isSmall && styles.small);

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

  const cleanUpCdRadarHandler = useRef<() => void>(() => {});
  const cleanUpActionPressedListener = useRef<() => void>(() => {});

  const gamepadTriggerState = useControlStore(state => state.gamepadTriggerState);
  const indicatorLeftClass = clsx(
    styles.gamepadTriggerIndicator,
    gamepadTriggerState === 'LT' && styles.ltIndicator,
    gamepadTriggerState === 'RT' && styles.rtIndicator,
  );

  const highlighted = useSkillStore(state => {
    const actionState = state.actionStates[actionId as AllAction];
    if (!actionState) return false;
    return actionState.isHighlighted || state.nextCombo.includes(actionId as AllAction);
  });
  const ready = useSkillStore(state => {
    const actionState = state.actionStates[actionId as AllAction];
    if (!actionState) return true;
    return actionState.isReady;
  });

  const handleButtonMount = useCallback(
    (buttonNode: HTMLButtonElement | null) => {
      cleanUpCdRadarHandler.current();
      cleanUpActionPressedListener.current();
      buttonRef.current = buttonNode;
      if (buttonNode && actionId) {
        cleanUpCdRadarHandler.current = getSkillSystem().registerCdRadarHandler(
          actionId as AllAction,
          (percentage: number) => {
            gcdOverlayRef.current?.style.setProperty('--gcd-progress', String(percentage));
            gcdOverlayRef.current?.classList.toggle(styles.active, percentage > 0);
          },
        );
        cleanUpActionPressedListener.current = gameEventSystem.on(
          'actionPressed',
          (event: ActionPressedEvent) => {
            if (event.actionId === actionId) {
              flashButton(buttonNode);
            }
          },
        );
      }
    },
    [actionId],
  );

  useEffect(() => {
    return () => {
      cleanUpCdRadarHandler.current();
      cleanUpActionPressedListener.current();
    };
  }, []);

  return (
    <button
      type="button"
      disabled={disabled || !actionId}
      className={clsx(buttonClasses, !readyRef.current && !ready && styles.notReady)}
      data-action-id={actionId}
      onMouseDown={handleMouseDown}
      ref={handleButtonMount}
    >
      <div className={styles.buttonFace}>
        <div className={styles.keyHint}>
          {keyMod ? <span className={styles.keyMod}>{keyMod}-</span> : null}
          <span className={styles.keyBase}>{keyBase}</span>
        </div>
        <div className={styles.buttonLabel}>{label}</div>
      </div>
      <div className={styles.gcdOverlay} ref={gcdOverlayRef}></div>
      <div className={styles.flashOverlay} ref={flashOverlayRef}></div>
      <ComboOverlay ref={comboOverlayRef} highlighted={highlighted} />
      <div className={indicatorLeftClass}></div>
    </button>
  );
};

export default BarButton;
