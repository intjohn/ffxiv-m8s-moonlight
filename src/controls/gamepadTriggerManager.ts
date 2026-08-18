import { useControlStore } from "@/store/controlStore";
import { type GamepadTriggerMode } from "@/store/gameStore";
import { GAMEPAD_TRIGGER_HOLD_THRESHOLD } from "@/constants";

export class GamepadTriggerManager {
  private ltPressedAt = 0;
  private rtPressedAt = 0;
  private leftTriggeredAt = 0;
  private rightTriggeredAt = 0;

  constructor(private readonly gamepadTriggerMode: GamepadTriggerMode) {}

  public handleLtPressed(now: number) {
    this.ltPressedAt = now;
    if (this.gamepadTriggerMode === 'hold') {
      useControlStore.getState().setGamepadTriggerState(this.rtPressedAt ? '' : 'LT');
    } else if (this.gamepadTriggerMode === 'both') {
      if (!this.leftTriggeredAt) {
        useControlStore.getState().setGamepadTriggerState(this.rtPressedAt ? '' : 'LT');
        this.leftTriggeredAt = now;
      }
    }
  }
  
  public handleLtReleased(now: number) {
    if (this.gamepadTriggerMode === 'oneClick') {
      useControlStore.getState().setGamepadTriggerState(prev => prev === 'LT' ? '' : 'LT');
    } else if (this.gamepadTriggerMode === 'hold') {
      useControlStore.getState().setGamepadTriggerState(this.rtPressedAt ? 'RT' : '');
    } else if (this.gamepadTriggerMode === 'both') {
      if (this.rtPressedAt) {
        // If RT is held, the state changes back to RT
        useControlStore.getState().setGamepadTriggerState('RT');
        this.leftTriggeredAt = 0;
      } else if (now - this.ltPressedAt >= GAMEPAD_TRIGGER_HOLD_THRESHOLD) {
        // If it's a release of holding LT, the state changes back to empty
        useControlStore.getState().setGamepadTriggerState('');
        this.leftTriggeredAt = 0;
      } else if (this.leftTriggeredAt !== this.ltPressedAt) {
        // If it's a release of LT click following a previous LT click which set LT state, the state resets to empty
        useControlStore.getState().setGamepadTriggerState('');
        this.leftTriggeredAt = 0;
      }
      // Otherwise it's a release of LT click which set LT state, do nothing
    }
    this.ltPressedAt = 0;
  }
  
  public handleRtPressed(now: number) {
    this.rtPressedAt = now;
    if (this.gamepadTriggerMode === 'hold') {
      useControlStore.getState().setGamepadTriggerState(this.ltPressedAt ? '' : 'RT');
    } else if (this.gamepadTriggerMode === 'both') {
      if (!this.rightTriggeredAt) {
        useControlStore.getState().setGamepadTriggerState('RT');
        this.rightTriggeredAt = now;
      }
    }
  }
  
  public handleRtReleased(now: number) {
    if (this.gamepadTriggerMode === 'oneClick') {
      useControlStore.getState().setGamepadTriggerState(prev => prev === 'RT' ? '' : 'RT');
    } else if (this.gamepadTriggerMode === 'hold') {
      useControlStore.getState().setGamepadTriggerState(this.ltPressedAt ? 'LT' : '');
    } else if (this.gamepadTriggerMode === 'both') {
      if (this.ltPressedAt) {
        // If LT is held, the state changes back to LT
        useControlStore.getState().setGamepadTriggerState('LT');
        this.rightTriggeredAt = 0;
      } else if (now - this.rtPressedAt >= GAMEPAD_TRIGGER_HOLD_THRESHOLD) {
        // If it's a release of holding RT, the state changes back to empty
        useControlStore.getState().setGamepadTriggerState('');
        this.rightTriggeredAt = 0;
      } else if (this.rightTriggeredAt !== this.rtPressedAt) {
        // If it's a release of RT click following a previous RT click which set RT state, the state resets to empty
        useControlStore.getState().setGamepadTriggerState('');
        this.rightTriggeredAt = 0;
      }
      // Otherwise it's a release of RT click which set RT state, do nothing
    }
    this.rtPressedAt = 0;
  }
}
