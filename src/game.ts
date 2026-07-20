import * as THREE from 'three';
import {
  clampCameraDistance,
  loadCameraDistance,
  saveCameraDistance,
} from './camera/cameraDistance.ts';
import { loadTiltCamera } from './camera/tiltCamera.ts';
import { Character } from './character/character.ts';
import {
  ALL_ROLES,
  CAMERA_HEIGHT_BIAS,
  CAMERA_LOOK_AT_Y,
  CAMERA_TILT_UNIT,
  CAMERA_ZOOM_STEP,
  DEFAULT_CAMERA_DISTANCE,
  DEFAULT_CAMERA_HORIZONTAL_ANGLE,
  DEFAULT_CAMERA_VERTICAL_ANGLE,
  DEFAULT_ROLE_POSITIONS,
  PC_BACKOFF_SPEED,
  PC_MOVE_DIAGONAL_BACKOFF_SPEED,
  PC_MOVE_DIAGONAL_SPEED,
  PC_MOVE_SPEED,
  PC_ROTATE_SPEED,
  type PartyRoleName,
} from './constants.ts';
import { ControllerBase } from './controls/controllerBase.ts';
import {
  GamepadController,
  type GamepadActionBinds,
} from './controls/gamepadController.ts';
import type { InputDevice } from './controls/inputDevice.ts';
import {
  KeyboardMouseController,
  loadSkillKeys,
  type MovementKeyBinds,
  type SkillKeyBinds,
} from './controls/keyboardMouseController.ts';
import {
  loadMovementMode,
  type MovementMode,
} from './controls/movementMode.ts';
import { Arena } from './scene/arena.ts';
import { Environment } from './scene/environment.ts';
import { playFloatingCombatText } from './scene/floatingCombatText.ts';
import { playSkillAttackVfx } from './scene/skillAttackVfx.ts';
import { BeckonMoonlightMechanic } from './mechanics/beckonMoonlight.ts';
import { playCountdownEndSfx, playCountdownSfx, playJumpSfx } from './audio/sfx.ts';
import { applyDeadZone } from './mechanics/damage.ts';
import {
  classifyPlayerFaults,
  type DamageResolvedPayload,
} from './mechanics/faults.ts';
import { COUNTDOWN_DURATION } from './mechanics/timing.ts';
import { NpcStrategyAI } from './ai/npcStrategy.ts';
import { SkillSystem, type AbilityId, type SkillId } from './skills/skillSystem.ts';
import { Hud } from './ui/hud.ts';
import { SkillBar } from './ui/skillBar.ts';
import { showRoleSelect, showResults } from './ui/roleSelect.ts';

export class Game {
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private arena!: Arena;
  private environment!: Environment;
  private player!: Character;
  private npcs: Character[] = [];
  private allCharacters: Character[] = [];
  private controller!: ControllerBase;
  private gamepadController: GamepadController | null = null;
  private mechanic!: BeckonMoonlightMechanic;
  private npcAI!: NpcStrategyAI;
  private skills!: SkillSystem;
  private skillBar!: SkillBar;
  private hud = new Hud();

  private cameraAngle = {
    horizontal: DEFAULT_CAMERA_HORIZONTAL_ANGLE,
    vertical: DEFAULT_CAMERA_VERTICAL_ANGLE,
  };
  private cameraTilt = 0;
  private cameraDistance = DEFAULT_CAMERA_DISTANCE;
  private movementMode: MovementMode = 'standard';
  private inputDevice: InputDevice = 'keyboard';

  private isPlaying = false;
  private controlEnabled = false;
  private movementEnabled = false;
  private playerRole: PartyRoleName = 'MT';

  private btnUp = false;
  private btnDown = false;
  private btnLeft = false;
  private btnRight = false;
  private btnUpLeft = false;
  private btnUpRight = false;
  private btnAutoMove = false;
  private btnMainRotate = false;
  private btnSubRotate = false;
  private jumpRequested = false;

  private playerFaults: string[] = [];
  private faultsClosed = false;
  private pendingScorePoints = 0;
  private isPendingScoreBonus = false;

  constructor() {
    this.initThree();
    showRoleSelect((
      role,
      skillKeys,
      movementKeys,
      advancedMode,
      inputDevice,
      gamepadBinds
    ) =>
      this.startGame(
        role,
        skillKeys,
        movementKeys,
        advancedMode,
        inputDevice,
        gamepadBinds
      )
    );
    this.animate();
  }

  private initThree() {
    const container = document.getElementById('gameContainer')!;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      35,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    const ambient = new THREE.AmbientLight(0xd4e8ff, 0.9);
    this.scene.add(ambient);
    const dir = new THREE.DirectionalLight(0xfff8ee, 1.3);
    dir.position.set(5, 30, 8);
    dir.castShadow = true;
    this.scene.add(dir);

    this.environment = new Environment(this.scene);
    this.arena = new Arena(this.scene);
    this.mechanic = new BeckonMoonlightMechanic(this.scene);
    this.skills = new SkillSystem();
    this.skillBar = new SkillBar('skillBar');
    this.skillBar.setKeyLabels(loadSkillKeys());

    this.skills.onStatsUpdate((stats) => this.hud.updateSkills(stats));
    this.skills.onPointsAwarded((points, isBonus) => {
      this.pendingScorePoints = points;
      this.isPendingScoreBonus = isBonus;
    });
    this.skillBar.onSkillClick((skill) => this.tryExecuteSkill(skill));
    this.skillBar.onAbilityClick((ability) => this.tryExecuteAbility(ability));
    this.skillBar.attach(this.skills);

    this.mechanic.onEvent((event, data) => {
      if (event === 'phaseChange') {
        this.hud.updatePhase(String(data));
        if (data === 'complete') this.endGame();
      }
      if (event === 'safeHalf') {
        const info = data as { safeNormal: THREE.Vector3 };
        // this.arena.showSafeHalfHighlight(info.safeNormal);
      }
      if (event === 'damageResolved') {
        this.recordPlayerFaults(data as DamageResolvedPayload);
        this.updatePartyHud();
      }
      if (event === 'heal') {
        this.updatePartyHud();
      }
      this.npcAI?.onMechanicEvent(event, data);
    });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  private setupControls() {
    this.controller.subscribeBtnUpPressed(() => {
      this.btnUp = true;
      this.btnAutoMove = false;
    });
    this.controller.subscribeBtnUpReleased(() => { this.btnUp = false; });
    this.controller.subscribeBtnDownPressed(() => {
      this.btnDown = true;
      this.btnAutoMove = false;
    });
    this.controller.subscribeBtnDownReleased(() => { this.btnDown = false; });
    this.controller.subscribeBtnLeftPressed(() => { this.btnLeft = true; });
    this.controller.subscribeBtnLeftReleased(() => { this.btnLeft = false; });
    this.controller.subscribeBtnRightPressed(() => { this.btnRight = true; });
    this.controller.subscribeBtnRightReleased(() => { this.btnRight = false; });
    this.controller.subscribeBtnUpLeftPressed(() => { this.btnUpLeft = true; });
    this.controller.subscribeBtnUpLeftReleased(() => { this.btnUpLeft = false; });
    this.controller.subscribeBtnUpRightPressed(() => { this.btnUpRight = true; });
    this.controller.subscribeBtnUpRightReleased(() => { this.btnUpRight = false; });
    this.controller.subscribeBtnAutoMovePressed(() => { this.btnAutoMove = !this.btnAutoMove; });
    this.controller.subscribeBtnJumpPressed(() => { this.jumpRequested = true; });
    this.controller.subscribeBtnMainRotatePressed(() => {
      this.btnMainRotate = true;
      if (this.btnSubRotate) {
        this.btnAutoMove = false;
      }
    });
    this.controller.subscribeBtnMainRotateReleased(() => { this.btnMainRotate = false; });
    this.controller.subscribeBtnSubRotatePressed(() => {
      this.btnSubRotate = true;
      if (this.btnMainRotate) {
        this.btnAutoMove = false;
      }
    });
    this.controller.subscribeBtnSubRotateReleased(() => { this.btnSubRotate = false; });

    this.controller.subscribeMainRotation((r) => {
      if (this.btnMainRotate) {
        this.cameraAngle.horizontal -= r.x * 0.003;
        this.cameraAngle.vertical = Math.max(
          0.1,
          Math.min(Math.PI / 2.5, this.cameraAngle.vertical + r.y * 0.003)
        );
      }
    });

    this.controller.subscribeSubRotation((r) => {
      if (this.btnSubRotate && this.controlEnabled) {
        this.cameraAngle.horizontal -= r.x * 0.003;
        this.cameraAngle.vertical = Math.max(
          0.1,
          Math.min(Math.PI / 2.5, this.cameraAngle.vertical + r.y * 0.003)
        );
        if (!this.player.getIsDown()) {
          this.player.rotateTo(this.cameraAngle.horizontal - Math.PI);
        }
      }
    });

    this.controller.subscribeZoom((deltaY) => {
      if (!this.isPlaying) return;
      const direction = Math.sign(deltaY);
      if (direction === 0) return;
      this.cameraDistance = clampCameraDistance(
        this.cameraDistance + direction * CAMERA_ZOOM_STEP
      );
      saveCameraDistance(this.cameraDistance);
    });

    const trySkill = (skill: SkillId) => this.tryExecuteSkill(skill);
    this.controller.subscribeBtnSkill1Pressed(() => trySkill(1));
    this.controller.subscribeBtnSkill2Pressed(() => trySkill(2));
    this.controller.subscribeBtnSkill3Pressed(() => trySkill(3));
    this.controller.subscribeBtnSkill4Pressed(() => trySkill(4));
    const tryAbility = (ability: AbilityId) => this.tryExecuteAbility(ability);
    this.controller.subscribeBtnAbility1Pressed(() => tryAbility(1));
    this.controller.subscribeBtnAbility2Pressed(() => tryAbility(2));
  }

  private playActionFeedback() {
    this.player.playSkillSwing();
    const points = this.pendingScorePoints;
    this.pendingScorePoints = 0;
    const boss = this.arena.getCenterBoss();
    const isBonus = this.isPendingScoreBonus;
    this.isPendingScoreBonus = false;
    playSkillAttackVfx(this.scene, this.player.getPosition(), boss, () => {
      if (points > 0) {
        playFloatingCombatText(boss, points, isBonus ? 'bonus' : 'score');
      }
    });
  }

  private tryExecuteSkill(skill: SkillId) {
    if (!this.isPlaying || this.player.getIsDown()) return;
    if (this.skills.executeSkill(skill)) {
      this.skillBar.flash(skill);
      this.playActionFeedback();
    }
  }

  private tryExecuteAbility(ability: AbilityId) {
    if (!this.isPlaying || this.player.getIsDown()) return;
    if (this.skills.executeAbility(ability)) {
      this.skillBar.flashAbility(ability);
      this.playActionFeedback();
    }
  }

  private startGame(
    role: PartyRoleName,
    skillKeys: SkillKeyBinds,
    movementKeys: MovementKeyBinds,
    advancedMode: boolean,
    inputDevice: InputDevice,
    gamepadBinds: GamepadActionBinds
  ) {
    this.playerRole = role;
    this.playerFaults = [];
    this.faultsClosed = false;
    this.inputDevice = inputDevice;
    this.skills.setAdvancedMode(advancedMode);
    this.skillBar.setSkillBarVisible(true);
    this.skillBar.setAdvancedVisible(advancedMode);

    if (inputDevice === 'gamepad') {
      this.gamepadController = new GamepadController(gamepadBinds);
      this.controller = this.gamepadController;
      this.skillBar.setGamepadKeyLabels(gamepadBinds);
    } else {
      const kbm = new KeyboardMouseController(this.renderer.domElement);
      kbm.configureMovementKeys(movementKeys);
      kbm.configureSkillKeys(skillKeys);
      this.controller = kbm;
      this.gamepadController = null;
      this.skillBar.setKeyLabels(skillKeys);
    }
    this.setupControls();

    this.cameraTilt = loadTiltCamera();
    this.cameraDistance = loadCameraDistance();
    this.movementMode = loadMovementMode();
    this.spawnCharacters(role);
    this.isPlaying = true;
    this.controlEnabled = true;
    this.runCountdown();
  }

  private spawnCharacters(playerRole: PartyRoleName) {
    for (const r of ALL_ROLES) {
      const pos = DEFAULT_ROLE_POSITIONS[r];
      const char = new Character(r, { x: pos.x, y: 0, z: pos.z });
      char.placeAt(new THREE.Vector3(pos.x, 0, pos.z), pos.rotation);
      char.addToScene(this.scene);

      if (r === playerRole) {
        this.player = char;
        this.addPlayerArrow(char);
      } else {
        this.npcs.push(char);
      }
      this.allCharacters.push(char);
    }

    this.mechanic.setCharacters(this.allCharacters);
    this.npcAI = new NpcStrategyAI(this.npcs, this.mechanic);
    this.hud.initPartyList(playerRole);
    this.updatePartyHud();
  }

  private addPlayerArrow(char: Character) {
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, -1.5);
    arrowShape.lineTo(-0.8, 0.8);
    arrowShape.lineTo(-0.3, 0.3);
    arrowShape.lineTo(0.3, 0.3);
    arrowShape.lineTo(0.8, 0.8);
    arrowShape.lineTo(0, -1.5);

    const arrow = new THREE.Mesh(
      new THREE.ShapeGeometry(arrowShape),
      new THREE.MeshLambertMaterial({ color: 0xffff00, side: THREE.DoubleSide })
    );
    arrow.rotation.x = -Math.PI / 2;
    arrow.position.y = 0.05;
    char.addEffect(arrow);
  }

  private runCountdown() {
    let remaining = COUNTDOWN_DURATION / 1000;
    this.hud.showCountdown(remaining);
    playCountdownSfx();
    const interval = setInterval(() => {
      remaining--;
      if (remaining > 0) {
        this.hud.showCountdown(remaining);
        playCountdownSfx();
      } else {
        playCountdownEndSfx();
        clearInterval(interval);
        this.hud.hideCountdown();
        this.movementEnabled = true;
        this.skills.start();
        this.mechanic.start();
      }
    }, 1000);
  }

  private updatePlayer() {
    if (!this.controlEnabled || this.player.getIsDown()) return;

    const camYaw = this.cameraAngle.horizontal - Math.PI;
    const stick = this.gamepadController?.getMoveStick() ?? null;

    if (this.inputDevice === 'gamepad' && stick) {
      if (!this.movementEnabled) {
        this.jumpRequested = false;
        return;
      }

      const moveYaw = camYaw + Math.atan2(-stick.x, -stick.y);
      this.player.rotateTo(moveYaw);
      const moveForward = PC_MOVE_SPEED;
      const airVx = Math.sin(moveYaw) * moveForward;
      const airVz = Math.cos(moveYaw) * moveForward;

      if (this.jumpRequested) {
        this.jumpRequested = false;
        if (this.player.isGrounded() && this.player.tryJump(airVx, airVz)) {
          playJumpSfx();
        }
      }

      if (this.player.isJumping()) {
        this.player.updateJump();
      } else {
        this.player.move(moveForward, 0);
      }

      applyDeadZone([this.player]);
      if (this.player.getIsDown()) {
        this.skills.setEnabled(false);
        this.faultsClosed = true;
      }
      return;
    }

    // Gamepad idle stick: still allow jump in place.
    if (this.inputDevice === 'gamepad') {
      if (!this.movementEnabled) {
        this.jumpRequested = false;
        return;
      }
      if (this.jumpRequested) {
        this.jumpRequested = false;
        if (this.player.isGrounded() && this.player.tryJump(0, 0)) {
          playJumpSfx();
        }
      }
      if (this.player.isJumping()) {
        this.player.updateJump();
      }
      applyDeadZone([this.player]);
      if (this.player.getIsDown()) {
        this.skills.setEnabled(false);
        this.faultsClosed = true;
      }
      return;
    }

    let forward = 0;
    let right = 0;

    if (this.btnUp) {
      if (!this.btnDown) {
        forward = 1;
      }
    } else if (this.btnDown) {
      forward = -1;
    }

    if (this.btnUpLeft) {
      if (!this.btnUpRight) {
        right = -1;
      }
    } else if (this.btnUpRight) {
      right = 1;
    }

    if (this.btnAutoMove) {
      forward = 1;
    }

    const isLegacy = this.movementMode === 'legacy';

    if (this.btnSubRotate && !isLegacy) {
      if (forward !== 1 && this.btnMainRotate) {
        forward += 1;
      }
      if (this.btnLeft) {
        if (!this.btnRight) {
          right = -1;
        }
      } else if (this.btnRight) {
        right = 1;
      }
    } else if (isLegacy) {
      if (this.btnMainRotate && this.btnSubRotate && forward !== 1) {
        forward += 1;
      }
      if (forward === 1) {
        if (this.btnLeft) {
          if (!this.btnRight) {
            this.player.rotateTo(camYaw + Math.PI / 4);
          }
        } else if (this.btnRight) {
          this.player.rotateTo(camYaw - Math.PI / 4);
        } else {
          this.player.rotateTo(camYaw);
        }
      } else if (forward === -1) {
        if (this.btnLeft) {
          if (!this.btnRight) {
            this.player.rotateTo(camYaw + Math.PI / 4 * 3);
          }
        } else if (this.btnRight) {
          this.player.rotateTo(camYaw - Math.PI / 4 * 3);
        } else {
          this.player.rotateTo(camYaw + Math.PI);
        }
        forward = 1;
      } else if (this.btnLeft) {
        if (!this.btnRight) {
          this.player.rotateTo(camYaw + Math.PI / 2);
          forward = 1;
        }
      } else if (this.btnRight) {
        this.player.rotateTo(camYaw - Math.PI / 2);
        forward = 1;
      }
    } else {
      if (this.btnLeft) {
        if (!this.btnRight) {
          this.player.rotate(PC_ROTATE_SPEED);
        }
      } else if (this.btnRight) {
        this.player.rotate(-PC_ROTATE_SPEED);
      }
    }

    if (!this.movementEnabled) {
      this.jumpRequested = false;
      return;
    }

    let moveForward = 0;
    let moveRight = 0;
    if (forward === 1) {
      if (right) {
        moveForward = PC_MOVE_DIAGONAL_SPEED;
        moveRight = right * PC_MOVE_DIAGONAL_SPEED;
      } else {
        moveForward = PC_MOVE_SPEED;
      }
    } else if (forward === -1) {
      if (right) {
        moveForward = -PC_MOVE_DIAGONAL_BACKOFF_SPEED;
        moveRight = right * PC_MOVE_DIAGONAL_BACKOFF_SPEED;
      } else {
        moveForward = -PC_BACKOFF_SPEED;
      }
    } else if (right) {
      moveRight = right * PC_MOVE_SPEED;
    }

    const yaw = this.player.getRotation();
    const airVx =
      Math.sin(yaw) * moveForward - Math.cos(yaw) * moveRight;
    const airVz =
      Math.cos(yaw) * moveForward + Math.sin(yaw) * moveRight;

    if (this.jumpRequested) {
      this.jumpRequested = false;
      if (this.player.isGrounded() && this.player.tryJump(airVx, airVz)) {
        playJumpSfx();
      }
    }

    if (this.player.isJumping()) {
      this.player.updateJump();
    } else if (moveForward || moveRight) {
      this.player.move(moveForward, moveRight);
    }

    applyDeadZone([this.player]);
    if (this.player.getIsDown()) {
      this.skills.setEnabled(false);
      this.faultsClosed = true;
    }
  }

  private updatePartyHud() {
    const hpByRole = {} as Record<PartyRoleName, number>;
    for (const char of this.allCharacters) {
      hpByRole[char.getRole()] = char.getHp();
    }
    this.hud.updatePartyHealth(hpByRole, this.playerRole);
    this.hud.updateHealth(this.player.getHp(), this.playerRole);
    if (this.player.getIsDown()) {
      this.skills.setEnabled(false);
    }
  }

  private updateCamera() {
    const playerPos = this.player.getPosition();
    const dist = this.cameraDistance;
    const h = this.cameraAngle.horizontal;
    const v = this.cameraAngle.vertical;
    const tilt = this.cameraTilt * CAMERA_TILT_UNIT;
    const focusY = CAMERA_LOOK_AT_Y + tilt;

    const targetX = playerPos.x + Math.sin(h) * Math.cos(v) * dist;
    const targetY = Math.sin(v) * dist + CAMERA_HEIGHT_BIAS + tilt;
    const targetZ = playerPos.z + Math.cos(h) * Math.cos(v) * dist;

    this.camera.position.set(targetX, targetY, targetZ);
    this.camera.lookAt(playerPos.x, focusY, playerPos.z);
  }

  private recordPlayerFaults(payload: DamageResolvedPayload) {
    if (this.faultsClosed) return;

    const playerRole = this.playerRole;
    const playerEvents = payload.events.filter((e) => e.role === playerRole);
    const playerDownAfter = this.player.getIsDown();
    const playerDownBefore = playerDownAfter && playerEvents.length === 0;

    const state = this.mechanic.getState();
    const pinkRoles =
      payload.patch === 1
        ? state.patch1PinkRoles
        : payload.patch === 2
          ? state.patch2PinkRoles
          : [];

    const { faults, closeRecording } = classifyPlayerFaults(
      payload,
      playerRole,
      pinkRoles,
      playerDownBefore,
      playerDownAfter
    );
    this.playerFaults.push(...faults);
    if (closeRecording) this.faultsClosed = true;
  }

  private endGame() {
    this.controlEnabled = false;
    this.movementEnabled = false;
    this.isPlaying = false;
    this.skills.stop();
    this.arena.hideSafeHalfHighlight();
    this.hud.hidePartyList();

    if (this.player.getIsDown()) this.faultsClosed = true;

    const stats = this.skills.getStats();
    showResults(
      stats,
      this.player.getHp(),
      !this.player.getIsDown(),
      this.playerFaults
    );
  }

  private animate() {
    requestAnimationFrame(() => this.animate());

    if (this.isPlaying) {
      this.gamepadController?.update();

      const queued = this.skills.tick(performance.now());
      if (queued !== null) {
        if (queued.kind === 'skill') {
          this.skillBar.flash(queued.id);
        } else {
          this.skillBar.flashAbility(queued.id);
        }
        this.playActionFeedback();
      }

      this.updatePlayer();
      this.npcAI?.update();
      for (const char of this.allCharacters) {
        char.updateAnimation();
      }
      applyDeadZone(this.npcs);
      this.updatePartyHud();
      this.updateCamera();
    }

    this.arena.updateWaymarks(this.camera);
    this.environment.update();
    this.mechanic.update(performance.now());
    this.renderer.render(this.scene, this.camera);
  }
}
