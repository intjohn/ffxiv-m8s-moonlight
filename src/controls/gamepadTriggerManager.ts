import { useControlStore } from '@/store/controlStore';
import { type GamepadTriggerMode } from '@/store/gameStore';
import { GAMEPAD_TRIGGER_HOLD_THRESHOLD } from '@/constants';
import { type GamepadButtonName, GAMEPAD_BUTTON_NAME_ID_MAP } from './gamepad';
import { buttonIdPressed } from './gamepadController';

type TriggerButton = Extract<GamepadButtonName, 'LT' | 'RT'>;

type TriggerButtonState = {
  pressed: boolean;
  hold: number;
  willFlip: boolean;
  onPressed: (dt: number) => void;
  onReleased: (dt: number) => void;
};

export class GamepadTriggerManager {
  private buttonState = {
    LT: {
      pressed: false as boolean,
      hold: 0 as number,
      willFlip: false as boolean,
      onPressed: (dt: number) => this.handleLtPressedClickMode(dt),
      onReleased: (dt: number) => this.handleLtReleasedClickMode(dt),
    },
    RT: {
      pressed: false as boolean,
      hold: 0 as number,
      willFlip: false as boolean,
      onPressed: (dt: number) => this.handleRtPressedClickMode(dt),
      onReleased: (dt: number) => this.handleRtReleasedClickMode(dt),
    },
  } satisfies Record<TriggerButton, TriggerButtonState>;

  constructor(private readonly gamepadTriggerMode: GamepadTriggerMode) {
    if (this.gamepadTriggerMode === 'oneClick') {
      this.buttonState.LT.onPressed = (dt: number) => this.handleLtPressedClickMode(dt);
      this.buttonState.LT.onReleased = (dt: number) => this.handleLtReleasedClickMode(dt);
      this.buttonState.RT.onPressed = (dt: number) => this.handleRtPressedClickMode(dt);
      this.buttonState.RT.onReleased = (dt: number) => this.handleRtReleasedClickMode(dt);
    } else if (this.gamepadTriggerMode === 'hold') {
      this.buttonState.LT.onPressed = (dt: number) => this.handleLtPressedHoldMode(dt);
      this.buttonState.LT.onReleased = (dt: number) => this.handleLtReleasedHoldMode(dt);
      this.buttonState.RT.onPressed = (dt: number) => this.handleRtPressedHoldMode(dt);
      this.buttonState.RT.onReleased = (dt: number) => this.handleRtReleasedHoldMode(dt);
    } else if (this.gamepadTriggerMode === 'both') {
      this.buttonState.LT.onPressed = (dt: number) => this.handleLtPressedBothMode(dt);
      this.buttonState.LT.onReleased = (dt: number) => this.handleLtReleasedBothMode(dt);
      this.buttonState.RT.onPressed = (dt: number) => this.handleRtPressedBothMode(dt);
      this.buttonState.RT.onReleased = (dt: number) => this.handleRtReleasedBothMode(dt);
    }
  }

  public update(dt: number, pad: Gamepad) {
    for (const [key, { onPressed, onReleased }] of Object.entries(this.buttonState) as [
      TriggerButton,
      TriggerButtonState,
    ][]) {
      const pressed = buttonIdPressed(pad, GAMEPAD_BUTTON_NAME_ID_MAP[key]);
      if (pressed) onPressed(dt);
      else onReleased(dt);
    }
  }

  private handleLtPressedClickMode(_dt: number) {
    if (!this.buttonState.LT.pressed) {
      this.buttonState.LT.pressed = true;
    }
  }

  private handleLtReleasedClickMode(_dt: number) {
    if (this.buttonState.LT.pressed) {
      this.buttonState.LT.pressed = false;
      useControlStore.getState().setGamepadTriggerState(prev => (prev === 'LT' ? '' : 'LT'));
    }
  }

  private handleLtPressedHoldMode(_dt: number) {
    if (!this.buttonState.LT.pressed) {
      this.buttonState.LT.pressed = true;
      useControlStore.getState().setGamepadTriggerState(this.buttonState.RT.pressed ? '' : 'LT');
    }
  }

  private handleLtReleasedHoldMode(_dt: number) {
    if (this.buttonState.LT.pressed) {
      this.buttonState.LT.pressed = false;
      useControlStore.getState().setGamepadTriggerState(this.buttonState.RT.pressed ? 'RT' : '');
    }
  }

  private handleLtPressedBothMode(dt: number) {
    if (!this.buttonState.LT.pressed) {
      this.buttonState.LT.pressed = true;
      this.buttonState.LT.hold = 0;
      useControlStore.getState().setGamepadTriggerState(prev => {
        this.buttonState.LT.willFlip = prev === 'LT';
        return this.buttonState.RT.pressed ? '' : 'LT';
      });
    } else {
      this.buttonState.LT.hold += dt;
    }
  }

  private handleLtReleasedBothMode(_dt: number) {
    if (this.buttonState.LT.pressed) {
      this.buttonState.LT.pressed = false;
      if (this.buttonState.RT.pressed) {
        useControlStore.getState().setGamepadTriggerState('RT');
      } else if (this.buttonState.LT.hold >= GAMEPAD_TRIGGER_HOLD_THRESHOLD) {
        // A release of holding
        useControlStore.getState().setGamepadTriggerState('');
      } else {
        // A release of one-click
        useControlStore.getState().setGamepadTriggerState(this.buttonState.LT.willFlip ? '' : 'LT');
      }
    }
  }

  private handleRtPressedClickMode(_dt: number) {
    if (!this.buttonState.RT.pressed) {
      this.buttonState.RT.pressed = true;
    }
  }

  private handleRtReleasedClickMode(_dt: number) {
    if (this.buttonState.RT.pressed) {
      this.buttonState.RT.pressed = false;
      useControlStore.getState().setGamepadTriggerState(prev => (prev === 'RT' ? '' : 'RT'));
    }
  }

  private handleRtPressedHoldMode(_dt: number) {
    if (!this.buttonState.RT.pressed) {
      this.buttonState.RT.pressed = true;
      useControlStore.getState().setGamepadTriggerState(this.buttonState.LT.pressed ? '' : 'RT');
    }
  }

  private handleRtReleasedHoldMode(_dt: number) {
    if (this.buttonState.RT.pressed) {
      this.buttonState.RT.pressed = false;
      useControlStore.getState().setGamepadTriggerState(this.buttonState.LT.pressed ? 'LT' : '');
    }
  }

  private handleRtPressedBothMode(dt: number) {
    if (!this.buttonState.RT.pressed) {
      this.buttonState.RT.pressed = true;
      this.buttonState.RT.hold = 0;
      useControlStore.getState().setGamepadTriggerState(prev => {
        this.buttonState.RT.willFlip = prev === 'RT';
        return this.buttonState.LT.pressed ? '' : 'RT';
      });
    } else {
      this.buttonState.RT.hold += dt;
    }
  }

  private handleRtReleasedBothMode(_dt: number) {
    if (this.buttonState.RT.pressed) {
      this.buttonState.RT.pressed = false;
      if (this.buttonState.LT.pressed) {
        useControlStore.getState().setGamepadTriggerState('LT');
      } else if (this.buttonState.RT.hold >= GAMEPAD_TRIGGER_HOLD_THRESHOLD) {
        useControlStore.getState().setGamepadTriggerState('');
      } else {
        useControlStore.getState().setGamepadTriggerState(this.buttonState.RT.willFlip ? '' : 'RT');
      }
    }
  }
}
