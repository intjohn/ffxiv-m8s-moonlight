import * as THREE from 'three';
import { clampCameraDistance, loadCameraDistance } from './camera/cameraDistance.ts';
import { loadTiltCamera } from './camera/tiltCamera.ts';
import { Character } from './character/character.ts';
import {
  CAMERA_HEIGHT_BIAS,
  CAMERA_LOOK_AT_Y,
  CAMERA_ROTATION_SCALE,
  CAMERA_TILT_UNIT,
  CAMERA_ZOOM_LERP_FACTOR,
  CAMERA_ZOOM_STEP,
  DEFAULT_CAMERA_DISTANCE,
  DEFAULT_CAMERA_HORIZONTAL_ANGLE,
  DEFAULT_CAMERA_VERTICAL_ANGLE,
  MAX_DELTA,
  LOGIC_STEP,
  PC_BACKOFF_SPEED,
  PC_MOVE_SPEED,
  PC_ROTATE_SPEED,
} from './constants.ts';
import { ALL_ROLES, type PartyRoleName } from '@/party/partyRole';
import { Arena } from './scene/arena.ts';
import { Environment } from './scene/environment.ts';
import { FloatingCombatTextManager } from './combat/floatingCombatText.ts';
import { BeckonMoonlightMechanic } from './mechanisms/beckonMoonlight/beckonMoonlight.ts';
import { playBgm, playSfx, preloadAudio, stopBgm } from './audio/audioManager.ts';
import { applyDeadZone } from './mechanisms/beckonMoonlight/damage.ts';
import {
  classifyPlayerFaults,
  type DamageResolvedPayload,
} from './mechanisms/beckonMoonlight/faults.ts';
import { COUNTDOWN_DURATION } from './mechanisms/beckonMoonlight/timing.ts';
import { NpcStrategyAI } from './mechanisms/beckonMoonlight/npcStrategy.ts';
import { getSkillSystem, SkillSystem } from './skills/skillSystem.ts';
import { SkillCaster } from './skills/skillCaster.ts';
import { InputManager, Movement } from './controls/inputManager.ts';
import { eventTimer } from './events/eventTimer.ts';
import { gTimer } from './gTimer.ts';
import { cameraContext } from './camera/cameraContext.ts';
import type { GameContext } from './gameContext.ts';
import { useGameStore } from './store/gameStore.ts';
import { useScoreStore } from './store/scoreStore.ts';
import { resetGameSession } from './store/resetGameSession.ts';
import { StateManager } from './combat/stateManager.ts';
import { disposeObject } from './utils/disposeObject.ts';
import { logicTicker, canvasTicker } from './ticker/ticker.ts';
import { materialManager } from './utils/materialManager.ts';

const DEFAULT_ROLE_POSITIONS: Record<PartyRoleName, { x: number; z: number; rotation: number }> = {
  MT: { x: -1.5, z: 0, rotation: Math.PI / 2 },
  ST: { x: 1.5, z: 0, rotation: -Math.PI / 2 },
  H1: { x: -2, z: -1.5, rotation: Math.PI / 4 },
  H2: { x: 2.5, z: 0, rotation: -Math.PI / 2 },
  D1: { x: -1.5, z: 2, rotation: -Math.PI / 4 },
  D2: { x: 1.5, z: 2, rotation: -Math.PI / 4 },
  D3: { x: -3, z: 0, rotation: Math.PI / 2 },
  D4: { x: 2, z: -2, rotation: 0 },
};

function calculateXzDistance(playerPosition: THREE.Vector3, cameraPosition: THREE.Vector3) {
  return Math.hypot(playerPosition.x - cameraPosition.x, playerPosition.z - cameraPosition.z);
}

export class Game {
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private arena!: Arena;
  private environment!: Environment;
  private player!: Character;
  private npcs: Character[] = [];
  private allCharacters: Character[] = [];
  private inputManager!: InputManager;
  private mechanic!: BeckonMoonlightMechanic;
  private npcAI!: NpcStrategyAI;
  private skills!: SkillSystem;
  private gameContext: GameContext;
  private stateManager!: StateManager;
  private skillCaster!: SkillCaster;

  private isLegacyMovement = useGameStore.getState().movementMode === 'legacy';
  private isCameraPivotDisabled = useGameStore.getState().disableCameraPivot;
  private isCameraPivot = this.isLegacyMovement && !this.isCameraPivotDisabled;

  private cameraAngle = {
    horizontal: DEFAULT_CAMERA_HORIZONTAL_ANGLE,
    vertical: DEFAULT_CAMERA_VERTICAL_ANGLE,
  };
  private cameraTilt = 0;
  private cameraDistance = DEFAULT_CAMERA_DISTANCE;
  private cameraTargetDistance = DEFAULT_CAMERA_DISTANCE;

  private isPlaying = false;
  // Whether the player can control the character.
  private controlEnabled = false;
  // Whether the character can move its position, jump and cast skills.
  private movementEnabled = false;

  private playerRole: PartyRoleName = 'MT';
  private accumulatedTime = 0;

  private faultsClosed = false;
  private eventTimer = eventTimer;

  private cleanUpCountdownListener = () => {};

  private lastLogicFpsUpdateTime = 0;
  private lastRenderFpsUpdateTime = 0;
  private logicFrameCount = 0;
  private renderFrameCount = 0;

  private animationFrameId = 0;
  private destroyed = false;

  constructor() {
    this.gameContext = {
      gameMode: {
        difficulty: 'normal',
      },
      gameState: {
        isPlaying: false,
      },
      player: null,
      camera: {
        horizontalAngle: 0,
        position: new THREE.Vector3(0, 0, 0),
      },
      scene: null,
      arena: null,
      floatingCombatTextManager: new FloatingCombatTextManager(),
    };
    this.stateManager = new StateManager(this.gameContext);
    this.initThree();
    void preloadAudio();
    this.startGame();
    gTimer.connect(document);
    gTimer.reset();
    this.animationFrameId = requestAnimationFrame(ts => this.animate(ts));
  }

  private initThree() {
    const container = document.getElementById('gameContainer')!;

    this.scene = new THREE.Scene();
    this.gameContext.scene = this.scene;
    this.skillCaster = new SkillCaster(this.gameContext);

    this.camera = new THREE.PerspectiveCamera(
      35,
      window.innerWidth / window.innerHeight,
      0.1,
      1000,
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
    this.arena = new Arena(this.scene, this.gameContext);
    this.gameContext.arena = this.arena;
    this.mechanic = new BeckonMoonlightMechanic(this.scene);
    this.skills = getSkillSystem();

    this.mechanic.onEvent((event, data) => {
      if (event === 'phaseChange') {
        if (data === 'complete') this.endGame();
      }
      if (event === 'damageResolved') {
        this.recordPlayerFaults(data as DamageResolvedPayload);
      }
      this.npcAI?.onMechanicEvent(event, data);
    });

    window.addEventListener('resize', this.onResize);
  }

  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  private startGame() {
    resetGameSession();
    this.skills.reset();
    eventTimer.reset();
    this.playerRole = useGameStore.getState().playerRole;
    this.faultsClosed = false;
    this.skills.setAdvancedMode(useGameStore.getState().gameMode === 'advanced');

    this.inputManager = new InputManager({
      canvas: this.renderer.domElement,
      isLegacyMovement: this.isLegacyMovement,
    });

    this.cameraTilt = loadTiltCamera();
    this.cameraDistance = loadCameraDistance();
    this.spawnCharacters(this.playerRole);
    this.updateCamera(null);
    this.updateCameraRender();
    this.isPlaying = true;
    this.gameContext.gameState.isPlaying = true;
    this.controlEnabled = true;
    this.inputManager.enable();
    useGameStore.getState().setGameState('playing');
    this.runCountdown();
  }

  private spawnCharacters(playerRole: PartyRoleName) {
    for (const r of ALL_ROLES) {
      const pos = DEFAULT_ROLE_POSITIONS[r];
      const char = new Character(
        r,
        { x: pos.x, y: 0, z: pos.z },
        this.gameContext,
        r === playerRole,
      );
      char.placeAt(new THREE.Vector3(pos.x, 0, pos.z), pos.rotation);
      char.addToScene(this.scene);

      if (r === playerRole) {
        this.player = char;
        this.gameContext.player = char;
        this.addPlayerArrow(char);
      } else {
        this.npcs.push(char);
      }
      this.allCharacters.push(char);
    }

    this.mechanic.setCharacters(this.allCharacters);
    this.npcAI = new NpcStrategyAI(
      this.npcs,
      this.mechanic,
      useGameStore.getState().spreadStrategy,
    );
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
      new THREE.MeshLambertMaterial({ color: 0xffff00, side: THREE.DoubleSide }),
    );
    arrow.rotation.x = -Math.PI / 2;
    arrow.position.y = 0.05;
    char.addBodyEffect(arrow);
  }

  private runCountdown() {
    let remaining = COUNTDOWN_DURATION;
    useGameStore.setState({ countdown: remaining });
    playSfx('countdown');
    const countdown = () => {
      remaining--;
      useGameStore.setState({ countdown: remaining });
      if (remaining > 0) {
        playSfx('countdown');
        const timeout = eventTimer.setTimeout(() => countdown(), 1);
        this.cleanUpCountdownListener = () => {
          eventTimer.clearTimeout(timeout);
        };
      } else {
        playSfx('countdownEnd');
        playBgm();
        this.movementEnabled = true;
        this.skills.start();
        this.mechanic.start();
      }
    };
    const timeout = eventTimer.setTimeout(() => countdown(), 1);
    this.cleanUpCountdownListener = () => {
      eventTimer.clearTimeout(timeout);
    };
  }

  private updatePlayer(dt: number, movement: Movement | null) {
    if (!this.controlEnabled || this.player.getIsDown() || !movement) return;

    const camYaw = this.cameraAngle.horizontal - Math.PI;
    let faceYaw = this.player.getRotation();

    if (movement.facing) {
      // Movement facing is camera based.
      faceYaw = camYaw + Math.atan2(movement.facing.left, movement.facing.forward);
      this.player.rotateTo(faceYaw);
    }

    if (movement.rotating) {
      const rotateFactor = movement.rotating.left ? 1 : -1;
      this.player.rotate(rotateFactor * PC_ROTATE_SPEED * dt);
    }

    if (!this.movementEnabled) {
      return;
    }

    let airVx = 0;
    let airVz = 0;

    if (movement.moving) {
      // Movement moving is character based.
      const moveDistance = movement.moving.forward < 0 ? PC_BACKOFF_SPEED * dt : PC_MOVE_SPEED * dt;
      const moveYaw = faceYaw + Math.atan2(movement.moving.left, movement.moving.forward);

      const yawDiffX = Math.sin(faceYaw - camYaw);
      if (yawDiffX && this.isCameraPivot) {
        const currentCameraDistance = calculateXzDistance(
          this.player.getPosition(),
          this.camera.position,
        );
        const yawOffset =
          (yawDiffX * 0.03 * (currentCameraDistance - this.cameraDistance)) / currentCameraDistance;
        faceYaw += yawOffset;
        this.player.rotateTo(faceYaw);
        this.cameraAngle.horizontal -= yawOffset;
      }

      airVx = Math.sin(moveYaw) * moveDistance;
      airVz = Math.cos(moveYaw) * moveDistance;
    }

    if (movement.tryingJump) {
      if (this.player.isGrounded() && this.player.tryJump(airVx, airVz)) {
        playSfx('jump');
      }
    }
    if (!this.player.isJumping() && movement.moving) {
      this.player.moveGlobal(airVx, airVz);
    }
    this.player.update();

    applyDeadZone([this.player]);
    if (this.player.getIsDown()) {
      this.skills.stop();
      this.faultsClosed = true;
    }
  }

  private updateCamera(movement: Movement | null) {
    if (movement?.cameraRotationDeltaX) {
      this.cameraAngle.horizontal -= movement.cameraRotationDeltaX * CAMERA_ROTATION_SCALE;
    }

    if (movement?.cameraRotationDeltaY) {
      this.cameraAngle.vertical = Math.max(
        0.1,
        Math.min(
          Math.PI / 2.5,
          this.cameraAngle.vertical + movement.cameraRotationDeltaY * CAMERA_ROTATION_SCALE,
        ),
      );
    }

    if (movement?.cameraZoomDelta) {
      this.cameraTargetDistance = clampCameraDistance(
        this.cameraDistance + movement.cameraZoomDelta * CAMERA_ZOOM_STEP,
      );
    }

    if (this.cameraDistance !== this.cameraTargetDistance) {
      this.cameraDistance = THREE.MathUtils.lerp(
        this.cameraDistance,
        this.cameraTargetDistance,
        CAMERA_ZOOM_LERP_FACTOR,
      );
    }

    if (movement?.canAdjustCamera) {
      const current = this.cameraAngle.horizontal;
      const target = this.player.getRotation() - Math.PI;
      const shortest =
        THREE.MathUtils.euclideanModulo(target - current + Math.PI, Math.PI * 2) - Math.PI;
      this.cameraAngle.horizontal = current + shortest * 0.15;
    }
  }

  private updateCameraRender() {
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

    this.gameContext.camera.position.copy(this.camera.position);
    cameraContext.horizontalAngle = this.cameraAngle.horizontal;
  }

  private recordPlayerFaults(payload: DamageResolvedPayload) {
    if (this.faultsClosed) return;

    const playerRole = this.playerRole;
    const playerEvents = payload.events.filter(e => e.role === playerRole);
    const playerDownAfter = this.player.getIsDown();
    const playerDownBefore = playerDownAfter && playerEvents.length === 0;

    const state = this.mechanic.getState();
    const pinkRoles =
      payload.patch === 1
        ? state.patch1PinkRoles
        : payload.patch === 2
          ? state.patch2PinkRoles
          : [];

    const { fault, closeRecording } = classifyPlayerFaults(
      payload,
      playerRole,
      pinkRoles,
      playerDownBefore,
      playerDownAfter,
    );
    if (fault) {
      useScoreStore.setState({ faults: [...useScoreStore.getState().faults, fault] });
    }
    if (closeRecording) this.faultsClosed = true;
  }

  private endGame() {
    this.controlEnabled = false;
    this.movementEnabled = false;
    this.isPlaying = false;
    this.gameContext.gameState.isPlaying = false;
    this.arena.hideSafeHalfHighlight();
    this.skills.stop();

    if (this.player.getIsDown()) this.faultsClosed = true;

    useGameStore.getState().setGameState('gameover');
  }

  private updateLogic(dt: number) {
    this.logicFrameCount += 1;
    const realNow = performance.now();
    if (realNow - this.lastLogicFpsUpdateTime >= 1000) {
      useGameStore
        .getState()
        .setLogicFps(
          Math.floor((this.logicFrameCount / (realNow - this.lastLogicFpsUpdateTime)) * 1000),
        );
      this.logicFrameCount = 0;
      this.lastLogicFpsUpdateTime = realNow;
    }
    if (this.isPlaying) {
      const movement = this.inputManager.update(dt);
      this.eventTimer.update(dt);
      this.skills.update(dt, movement);
      this.updatePlayer(dt, movement);
      this.updateCamera(movement);

      this.npcAI?.update();
      this.skillCaster.update(dt);

      applyDeadZone(this.npcs);
    } else {
      this.inputManager.update(dt);
      this.skills.update(dt);
    }
    this.stateManager.update(dt);
    this.mechanic.update(dt);
  }

  private updateCanvas(now: number, dt: number, alpha: number) {
    const realNow = performance.now();
    this.renderFrameCount += 1;
    if (realNow - this.lastRenderFpsUpdateTime >= 1000) {
      useGameStore
        .getState()
        .setRenderFps(
          Math.floor((this.renderFrameCount / (realNow - this.lastRenderFpsUpdateTime)) * 1000),
        );
      this.renderFrameCount = 0;
      this.lastRenderFpsUpdateTime = realNow;
    }
    this.skills.updateRender(alpha);

    if (this.isPlaying) {
      for (const char of this.allCharacters) {
        char.updateAnimation(alpha);
      }
      this.updateCameraRender();
      this.skillCaster?.updateRender(alpha);
      this.arena.update(dt);
      this.environment.update(dt);
      this.mechanic.updateRender(now, alpha);
    }
    this.gameContext.floatingCombatTextManager?.update(dt);

    this.renderer.render(this.scene, this.camera);
  }

  private animate(ts: DOMHighResTimeStamp) {
    if (this.destroyed) return;
    this.animationFrameId = requestAnimationFrame(ts => this.animate(ts));

    gTimer.update(ts);
    const now = gTimer.getElapsed();

    const dt = gTimer.getDelta();
    this.accumulatedTime += Math.min(Math.max(dt, 0), MAX_DELTA);

    while (this.accumulatedTime >= LOGIC_STEP) {
      this.accumulatedTime -= LOGIC_STEP;
      this.updateLogic(LOGIC_STEP);
      logicTicker.update(LOGIC_STEP, now, 0);
    }

    const alpha = this.accumulatedTime / LOGIC_STEP;

    this.updateCanvas(now, dt, alpha);
    canvasTicker.update(dt, now, alpha);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;

    this.isPlaying = false;
    this.controlEnabled = false;
    this.movementEnabled = false;
    this.gameContext.gameState.isPlaying = false;

    cancelAnimationFrame(this.animationFrameId);
    window.removeEventListener('resize', this.onResize);
    this.cleanUpCountdownListener();
    stopBgm();
    eventTimer.reset();
    gTimer.reset();
    gTimer.disconnect();

    this.mechanic.destroy();
    this.gameContext.floatingCombatTextManager?.destroy();
    this.skillCaster.destroy();
    for (const char of this.allCharacters) {
      char.destroy();
    }
    this.inputManager.destroy();
    this.stateManager.destroy();
    this.skills.reset();
    resetGameSession();

    this.npcs = [];
    this.allCharacters = [];
    this.gameContext.player = null;
    this.gameContext.scene = null;
    this.gameContext.arena = null;
    this.gameContext.floatingCombatTextManager = null;

    disposeObject(this.scene);
    this.renderer.dispose();
    this.renderer.domElement.remove();

    materialManager.dispose();
  }
}
