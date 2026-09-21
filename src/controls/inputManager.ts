import { GamepadController } from './gamepadController.ts';
import { KeyboardMouseController } from './keyboardMouseController.ts';
import type { AllAction } from '../skills/actions.ts';
import { ControllerBase, ControllerRotation } from './controllerBase.ts';
import { gameEventSystem } from '@/events/gameEventSystem.ts';
import { HotbarClickEvent } from '@/events/gameEvents.ts';
import { useGameStore } from '@/store/gameStore.ts';
import { MOUSE_ZOOM_FACTOR } from '@/constants.ts';

const SQRT_0_5 = Math.sqrt(0.5);

export interface InputManagerOptions {
  canvas: HTMLCanvasElement;
  isLegacyMovement?: boolean;
}

export interface Movement {
  rotating: { left: boolean } | null;
  facing: { left: number; forward: number } | null; // camera based direction
  moving: { left: number; forward: number } | null; // character based direction
  tryingJump: boolean;
  tryingAction: AllAction | null;
  cameraRotationDeltaX: number;
  cameraRotationDeltaY: number;
  cameraZoomDelta: number;
  canAdjustCamera: boolean;
}

export class InputManager {
  private gamepadController: GamepadController | null = null;
  private keyboardMouseController: KeyboardMouseController | null = null;

  private enabled: boolean = false;
  private isLegacyMovement: boolean = false;

  private rotating: boolean = false;
  private rotatingLeft: boolean = false;
  private facing: boolean = false;
  private facingLeft: number = 0;
  private facingForward: number = 0;
  private moving: boolean = false;
  private movingLeft: number = 0;
  private movingForward: number = 0;
  private tryingJump = false;
  private tryingAction: AllAction | null = null;
  private isAutoRunning = false;

  private cameraRotationDeltaX: number = 0;
  private cameraRotationDeltaY: number = 0;
  private cameraZoomDelta: number = 0;

  private keyForward: boolean = false;
  private keyBackward: boolean = false;
  private keyLeft: boolean = false;
  private keyRight: boolean = false;
  private keyStrafeLeft: boolean = false;
  private keyStrafeRight: boolean = false;
  private keyMainRotate: boolean = false;
  private keySubRotate: boolean = false;

  private cleanupHotbarClickListener = () => {};

  constructor(options: InputManagerOptions) {
    this.isLegacyMovement = options.isLegacyMovement ?? false;
    this.keyboardMouseController = new KeyboardMouseController(options.canvas);
    let controller: ControllerBase = this.keyboardMouseController;

    // Wire mouse control for both keyboard/mouse and gamepad controllers.
    this.keyboardMouseController.subscribeMainRotation(rotation => this.onMainRotation(rotation));
    this.keyboardMouseController.subscribeSubRotation(rotation => this.onSubRotation(rotation));
    this.keyboardMouseController.subscribeZoom(delta => this.onZoom(delta * MOUSE_ZOOM_FACTOR));
    this.keyboardMouseController.subscribeBtnAutoMovePressed(() => this.onAutoRunningClicked());
    this.keyboardMouseController.subscribeBtnMainRotatePressed(() => this.onMainRotatePressed());
    this.keyboardMouseController.subscribeBtnMainRotateReleased(() => this.onMainRotateReleased());
    this.keyboardMouseController.subscribeBtnSubRotatePressed(() => this.onSubRotatePressed());
    this.keyboardMouseController.subscribeBtnSubRotateReleased(() => this.onSubRotateReleased());

    if (useGameStore.getState().inputDevice === 'gamepad') {
      this.gamepadController = new GamepadController();
      this.gamepadController.subscribeMainRotation(rotation => this.onCameraRotation(rotation));
      this.gamepadController.subscribeZoom(delta => this.onZoom(delta));
      controller = this.gamepadController;
    } else {
      this.keyboardMouseController.subscribeBtnUpPressed(() => this.onKeyUpPressed());
      this.keyboardMouseController.subscribeBtnUpReleased(() => this.onKeyUpReleased());
      this.keyboardMouseController.subscribeBtnDownPressed(() => this.onKeyDownPressed());
      this.keyboardMouseController.subscribeBtnDownReleased(() => this.onKeyDownReleased());
      this.keyboardMouseController.subscribeBtnLeftPressed(() => this.onKeyLeftPressed());
      this.keyboardMouseController.subscribeBtnLeftReleased(() => this.onKeyLeftReleased());
      this.keyboardMouseController.subscribeBtnRightPressed(() => this.onKeyRightPressed());
      this.keyboardMouseController.subscribeBtnRightReleased(() => this.onKeyRightReleased());
      this.keyboardMouseController.subscribeBtnUpLeftPressed(() => this.onKeyUpLeftPressed());
      this.keyboardMouseController.subscribeBtnUpLeftReleased(() => this.onKeyUpLeftReleased());
      this.keyboardMouseController.subscribeBtnUpRightPressed(() => this.onKeyUpRightPressed());
      this.keyboardMouseController.subscribeBtnUpRightReleased(() => this.onKeyUpRightReleased());

      this.cleanupHotbarClickListener = gameEventSystem.on(
        'hotbarClick',
        (event: HotbarClickEvent) => {
          if (this.enabled) {
            this.handleAction(event.actionId);
          }
        },
      );
    }

    // Wire key-pressing actions based on which controller player has chosen.
    controller.subscribeBtnSkill1Pressed(() => this.onAction('skill1'));
    controller.subscribeBtnSkill2Pressed(() => this.onAction('skill2'));
    controller.subscribeBtnSkill3Pressed(() => this.onAction('skill3'));
    controller.subscribeBtnSkill4Pressed(() => this.onAction('skill4'));
    controller.subscribeBtnAbility1Pressed(() => this.onAction('ability1'));
    controller.subscribeBtnAbility2Pressed(() => this.onAction('ability2'));
    controller.subscribeBtnJumpPressed(() => this.onJump());
    controller.subscribeBtnSprintPressed(() => this.onAction('sprint'));
    controller.subscribeBtnArmLengthPressed(() => this.onAction('armLength'));
  }

  destroy(): void {
    this.cleanupHotbarClickListener();
    this.keyboardMouseController?.dispose();
    this.gamepadController?.dispose();
  }

  enable(reset: boolean = true): void {
    if (reset) {
      this.reset();
    }
    this.enabled = true;
  }

  disable(): void {
    this.enabled = false;
  }

  reset(): void {
    this.cameraRotationDeltaX = 0;
    this.cameraRotationDeltaY = 0;
    this.cameraZoomDelta = 0;
    this.rotating = false;
    this.rotatingLeft = false;
    this.facing = false;
    this.facingLeft = 0;
    this.facingForward = 0;
  }

  update(dt: number): Movement | null {
    if (this.gamepadController && this.enabled) {
      this.gamepadController.update(dt);
      const moveStick = this.gamepadController.getMoveStick();
      if (moveStick) {
        if (this.isLegacyMovement) {
          this.facing = true;
          this.facingLeft = -moveStick.x;
          this.facingForward = -moveStick.y;
          this.moving = true;
          this.movingLeft = 0;
          this.movingForward = 1;
        } else {
          this.keyForward = moveStick.y < 0 && Math.abs(moveStick.y) >= Math.abs(moveStick.x);
          this.keyBackward = moveStick.y > 0 && Math.abs(moveStick.y) >= Math.abs(moveStick.x);
          this.keyStrafeLeft = moveStick.x < 0;
          this.keyStrafeRight = moveStick.x > 0;
          this.determineMoving();
        }
      } else {
        this.facing = false;
        this.moving = false;
      }
    }
    return this.enabled ? this.getMovement() : null;
  }

  getMovement(): Movement {
    const ret: Movement = {
      rotating: this.rotating ? { left: this.rotatingLeft } : null,
      facing: this.facing ? { left: this.facingLeft, forward: this.facingForward } : null,
      moving: this.moving ? { left: this.movingLeft, forward: this.movingForward } : null,
      tryingJump: this.tryingJump,
      tryingAction: this.tryingAction,
      cameraRotationDeltaX: this.cameraRotationDeltaX,
      cameraRotationDeltaY: this.cameraRotationDeltaY,
      cameraZoomDelta: this.cameraZoomDelta,
      canAdjustCamera:
        !this.keyMainRotate &&
        !this.keySubRotate &&
        !this.isLegacyMovement &&
        (this.moving || this.rotating),
    };
    this.cameraRotationDeltaX = 0;
    this.cameraRotationDeltaY = 0;
    this.cameraZoomDelta = 0;
    this.tryingJump = false;
    this.tryingAction = null;
    return ret;
  }

  private onCameraRotation(rotation: ControllerRotation) {
    if (!this.enabled) return;
    this.cameraRotationDeltaX += rotation.x;
    this.cameraRotationDeltaY += rotation.y;
  }

  private onAction(action: AllAction) {
    if (!this.enabled) return;
    gameEventSystem.emit('actionPressed', { actionId: action });
    this.handleAction(action);
  }

  /**
   * Handles the attack action. This is separated from the onAttackAction method
   * to prevent actionPressed event being recursively triggered by the hotbarClick event.
   * @param action - The attack action to handle.
   * @returns
   */
  private handleAction(action: AllAction) {
    if (!this.enabled) return;
    this.tryingAction = action;
  }

  private onJump() {
    if (!this.enabled) return;
    this.tryingJump = true;
    gameEventSystem.emit('actionPressed', { actionId: 'jump' });
  }

  private onKeyUpPressed() {
    if (!this.enabled) return;
    this.keyForward = true;
    this.isAutoRunning = false;
    this.determineMoving();
  }

  private onKeyUpReleased() {
    if (!this.enabled) return;
    this.keyForward = false;
    this.determineMoving();
  }

  private onKeyDownPressed() {
    if (!this.enabled) return;
    this.keyBackward = true;
    this.isAutoRunning = false;
    this.determineMoving();
  }

  private onKeyDownReleased() {
    if (!this.enabled) return;
    this.keyBackward = false;
    this.determineMoving();
  }

  private onKeyLeftPressed() {
    if (!this.enabled) return;
    this.keyLeft = true;
    this.determineMoving();
  }

  private onKeyLeftReleased() {
    if (!this.enabled) return;
    this.keyLeft = false;
    this.determineMoving();
  }

  private onKeyRightPressed() {
    if (!this.enabled) return;
    this.keyRight = true;
    this.determineMoving();
  }

  private onKeyRightReleased() {
    if (!this.enabled) return;
    this.keyRight = false;
    this.determineMoving();
  }

  private onKeyUpLeftPressed() {
    if (!this.enabled) return;
    this.keyStrafeLeft = true;
    this.isAutoRunning = false;
    this.determineMoving();
  }

  private onKeyUpLeftReleased() {
    if (!this.enabled) return;
    this.keyStrafeLeft = false;
    this.determineMoving();
  }

  private onKeyUpRightPressed() {
    if (!this.enabled) return;
    this.keyStrafeRight = true;
    this.isAutoRunning = false;
    this.determineMoving();
  }

  private onKeyUpRightReleased() {
    if (!this.enabled) return;
    this.keyStrafeRight = false;
    this.determineMoving();
  }

  private onMainRotatePressed() {
    if (!this.enabled) return;
    this.keyMainRotate = true;
    this.isAutoRunning = this.isAutoRunning && !this.keySubRotate;
    this.determineMoving();
  }

  private onMainRotateReleased() {
    if (!this.enabled) return;
    this.keyMainRotate = false;
    this.determineMoving();
  }

  private onSubRotatePressed() {
    if (!this.enabled) return;
    this.keySubRotate = true;
    this.isAutoRunning = this.isAutoRunning && !this.keyMainRotate;
    this.determineMoving();
  }

  private onSubRotateReleased() {
    if (!this.enabled) return;
    this.keySubRotate = false;
    this.determineMoving();
  }

  private onMainRotation(rotation: ControllerRotation) {
    if (!this.enabled || !this.keyMainRotate) return;
    this.cameraRotationDeltaX += rotation.x;
    this.cameraRotationDeltaY += rotation.y;
  }

  private onSubRotation(rotation: ControllerRotation) {
    if (!this.enabled || this.keyMainRotate || !this.keySubRotate) return;
    this.cameraRotationDeltaX += rotation.x;
    this.cameraRotationDeltaY += rotation.y;
  }

  private onZoom(delta: number) {
    if (!this.enabled) return;
    this.cameraZoomDelta += delta;
  }

  private onAutoRunningClicked() {
    if (!this.enabled) return;
    this.isAutoRunning = !this.isAutoRunning;
    this.determineMoving();
  }

  private determineMoving() {
    this.moving = false;
    this.facing = false;
    this.rotating = false;

    let forward = 0;
    if (this.keyForward) {
      forward = 1;
    }
    if (this.keyBackward) {
      forward -= 1;
    }
    if (forward < 1 && this.keyMainRotate && this.keySubRotate) {
      forward += 1;
    }
    if (this.isAutoRunning) {
      forward = 1;
    }

    let strafeLeft = 0;
    if (this.keyLeft || this.keyStrafeLeft) {
      if (!this.keyRight && !this.keyStrafeRight) {
        strafeLeft = 1;
      }
    } else if (this.keyRight || this.keyStrafeRight) {
      strafeLeft = -1;
    }

    if (this.isLegacyMovement) {
      if (forward > 0) {
        this.moving = true;
        this.facing = true;
        this.movingForward = 1;
        this.movingLeft = 0;
        if (!strafeLeft) {
          this.facingForward = 1;
          this.facingLeft = 0;
        } else {
          this.facingForward = SQRT_0_5;
          this.facingLeft = strafeLeft * SQRT_0_5;
        }
      } else if (forward < 0) {
        this.moving = true;
        this.facing = true;
        if (!strafeLeft) {
          this.facingForward = -1;
          this.facingLeft = 0;
          this.movingForward = 1;
          this.movingLeft = 0;
        } else if (this.keyStrafeLeft || this.keyStrafeRight) {
          this.facingForward = SQRT_0_5;
          this.facingLeft = -strafeLeft * SQRT_0_5;
          this.movingForward = -1;
          this.movingLeft = 0;
        } else {
          this.facingForward = -SQRT_0_5;
          this.facingLeft = strafeLeft * SQRT_0_5;
          this.movingForward = 1;
          this.movingLeft = 0;
        }
      } else if (strafeLeft) {
        this.moving = true;
        this.facing = true;
        if (this.keyStrafeLeft || this.keyStrafeRight) {
          this.facingForward = 1;
          this.facingLeft = 0;
          this.movingForward = 0;
          this.movingLeft = strafeLeft;
        } else {
          this.facingForward = 0;
          this.facingLeft = strafeLeft;
          this.movingForward = 1;
          this.movingLeft = 0;
        }
      }
    } else {
      // Standard movement
      if (this.keySubRotate) {
        // Mouse sub-key is being pressed, facing aligning with camera.
        this.facing = true;
        this.facingForward = 1;
        this.facingLeft = 0;

        if (forward > 0) {
          this.moving = true;
          if (!strafeLeft) {
            this.movingForward = 1;
            this.movingLeft = 0;
          } else {
            this.movingLeft = strafeLeft * SQRT_0_5;
            this.movingForward = SQRT_0_5;
          }
        } else if (forward < 0) {
          this.moving = true;
          if (!strafeLeft) {
            this.movingForward = -1;
            this.movingLeft = 0;
          } else {
            this.movingLeft = strafeLeft * SQRT_0_5;
            this.movingForward = -SQRT_0_5;
          }
        } else if (strafeLeft) {
          this.moving = true;
          this.movingForward = 0;
          this.movingLeft = strafeLeft;
        }
      } else {
        // Mouse sub-key is being released
        if (this.keyLeft) {
          if (!this.keyRight) {
            this.rotating = true;
            this.rotatingLeft = true;
          }
        } else if (this.keyRight) {
          this.rotating = true;
          this.rotatingLeft = false;
        }
        if (forward > 0) {
          this.moving = true;
          if (this.keyStrafeLeft) {
            if (!this.keyStrafeRight) {
              this.movingForward = SQRT_0_5;
              this.movingLeft = SQRT_0_5;
            }
          } else if (this.keyStrafeRight) {
            this.movingForward = SQRT_0_5;
            this.movingLeft = -SQRT_0_5;
          } else {
            this.movingForward = 1;
            this.movingLeft = 0;
          }
        } else if (forward < 0) {
          this.moving = true;
          if (this.keyStrafeLeft) {
            if (!this.keyStrafeRight) {
              this.movingForward = -SQRT_0_5;
              this.movingLeft = SQRT_0_5;
            }
          } else if (this.keyStrafeRight) {
            this.movingForward = -SQRT_0_5;
            this.movingLeft = -SQRT_0_5;
          } else {
            this.movingForward = -1;
            this.movingLeft = 0;
          }
        } else if (this.keyStrafeLeft) {
          if (!this.keyStrafeRight) {
            this.moving = true;
            this.movingForward = 0;
            this.movingLeft = 1;
          }
        } else if (this.keyStrafeRight) {
          this.moving = true;
          this.movingForward = 0;
          this.movingLeft = -1;
        }
      }
    }
  }
}
