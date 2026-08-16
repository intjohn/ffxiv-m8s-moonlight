import { useCallback, useEffect, useRef } from 'react';
import CrossBar from './CrossBar';
import HotBar from './HotBar';
import styles from './ActionBar.module.css';
import { AllAction } from '@/skills/actions';
import { BarButtonHandle } from './BarButton';
import { gameEventSystem } from '@/events/gameEventSystem';
import { ActionPressedEvent } from '@/events/gameEvents';
import { useGameStore } from '@/store/gameStore';

export interface ActionBarProps {
  disabled: boolean;
}

const ActionBar = ({ disabled }: ActionBarProps) => {
  const inputDevice = useGameStore(state => state.inputDevice);

  const buttonHandleRef = useRef<Record<AllAction, BarButtonHandle | null>>({
    skill1: null,
    skill2: null,
    skill3: null,
    skill4: null,
    ability1: null,
    ability2: null,
    jump: null,
    zoomTrigger: null,
  });

  const onButtonMount = useCallback((actionId: AllAction, handle: BarButtonHandle | null) => {
    buttonHandleRef.current[actionId] = handle;
  }, []);

  useEffect(() => {
    return gameEventSystem.on('setBarButtonHighlight', (...actions: AllAction[]) => {
      Object.entries(buttonHandleRef.current).forEach(([actionId, handle]) => {
        if (actions.includes(actionId as AllAction)) {
          handle?.setHighlight(true);
        } else {
          handle?.setHighlight(false);
        }
      });
    });
  }, []);

  useEffect(() => {
    return gameEventSystem.on('setBarButtonReady', (...actions: AllAction[]) => {
      Object.entries(buttonHandleRef.current).forEach(([actionId, handle]) => {
        if (actions.includes(actionId as AllAction)) {
          handle?.setReady(true);
        } else if (actionId.startsWith('ability')) {
          handle?.setReady(false);
        }
      });
    });
  }, []);

  useEffect(() => {
    return gameEventSystem.on('setBarButtonCd', (gcd: number | null, a1cd: number | null, a2cd: number | null) => {
      if (gcd !== null) {
        buttonHandleRef.current.skill1?.setGcdProgress(gcd);
        buttonHandleRef.current.skill2?.setGcdProgress(gcd);
        buttonHandleRef.current.skill3?.setGcdProgress(gcd);
        buttonHandleRef.current.skill4?.setGcdProgress(gcd);
      }
      if (a1cd !== null) {
        buttonHandleRef.current.ability1?.setGcdProgress(a1cd);
      }
      if (a2cd !== null) {
        buttonHandleRef.current.ability2?.setGcdProgress(a2cd);
      }
    });
  }, []);

  useEffect(() => {
    return gameEventSystem.on('actionPressed', ({ actionId }: ActionPressedEvent) => {
      buttonHandleRef.current[actionId]?.setPressed();
    });
  }, []);

  return (
    <div className={styles.actionBar}>
      {inputDevice === 'gamepad' ?
        <CrossBar disabled={disabled} onButtonMount={onButtonMount} /> :
        <HotBar disabled={disabled} onButtonMount={onButtonMount} />}
    </div>
  )
};

export default ActionBar;
