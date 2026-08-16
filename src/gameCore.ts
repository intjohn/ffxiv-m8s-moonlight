import * as THREE from 'three';
import {
  clampCameraDistance,
  loadCameraDistance,
} from './camera/cameraDistance.ts';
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
  PC_BACKOFF_SPEED,
  PC_MOVE_SPEED,
  PC_ROTATE_SPEED,
  ORB_START_Y,
} from './constants.ts';
import { ALL_ROLES, type PartyRoleName } from '@/party/partyRole';
import { Arena } from './scene/arena.ts';
import { Environment } from './scene/environment.ts';
import { FloatingCombatTextManager } from './combat/floatingCombatText.ts';
import { BeckonMoonlightMechanic } from './mechanics/beckonMoonlight.ts';
import { getBossHitImpactPoint } from './mechanics/bossCloneMesh.ts';
import { playSfx } from './audio/audioManager.ts';
import { applyDeadZone } from './mechanics/damage.ts';
import {
  classifyPlayerFaults,
  type DamageResolvedPayload,
} from './mechanics/faults.ts';
import { COUNTDOWN_DURATION } from './mechanics/timing.ts';
import { NpcStrategyAI } from './ai/npcStrategy.ts';
import { SkillSystem, type AbilityId, type SkillId } from './skills/skillSystem.ts';
import { AttackAction } from './skills/actions.ts';
import { InputManager, Movement } from './controls/inputManager.ts';
import { eventTimer, gTimer } from './events/eventTimer.ts';
import { cameraContext } from './camera/cameraContext.ts';
import type { GameContext } from './gameContext.ts';
import { ThunderBolt } from './skills/thunerBolt.ts';
import { useGameStore } from './store/gameStore.ts';
import { ProjectileSystem } from './combat/projectileSystem.ts';
import { CounterAnimation } from './ui/counterAnimation.ts';
import { useScoreStore } from './store/scoreStore.ts';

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
  // private skillBar!: SkillBar;
  private gameContext: GameContext;

  private cameraAngle = {
    horizontal: DEFAULT_CAMERA_HORIZONTAL_ANGLE,
    vertical: DEFAULT_CAMERA_VERTICAL_ANGLE,
  };
  private cameraTilt = 0;
  private cameraDistance = DEFAULT_CAMERA_DISTANCE;
  private cameraTargetDistance = DEFAULT_CAMERA_DISTANCE;

  private isPlaying = false;
  private controlEnabled = false;
  private movementEnabled = false;
  private playerRole: PartyRoleName = 'MT';
  private lastAnimationTime = 0;

  private actionIdMap: Record<AttackAction, number> = {
    skill1: 1,
    skill2: 2,
    skill3: 3,
    skill4: 4,
    ability1: 1,
    ability2: 2,
  };

  private playerFaults: string[] = [];
  private faultsClosed = false;
  private pendingScorePoints = 0;
  private isPendingScoreBonus = false;
  private eventTimer = eventTimer;
  private thunderBolt!: ThunderBolt;

  private scoreSystem: CounterAnimation;

  private cleanUpCountdownListener = () => {};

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
      projectileSystem: null,
      floatingCombatTextManager: new FloatingCombatTextManager(),
    };
    this.initThree();
    this.startGame();
    gTimer.connect(document);
    this.scoreSystem = new CounterAnimation();
    this.animate(gTimer.getElapsed());
  }

  private initThree() {
    const container = document.getElementById('gameContainer')!;

    this.scene = new THREE.Scene();
    this.gameContext.scene = this.scene;
    this.gameContext.projectileSystem = new ProjectileSystem(this.gameContext);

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
    this.arena = new Arena(this.scene, this.gameContext);
    this.gameContext.arena = this.arena;
    this.mechanic = new BeckonMoonlightMechanic(this.scene);
    this.skills = new SkillSystem(this.gameContext);
    // this.skillBar = new SkillBar('skillBar');
    // this.skillBar.setKeyLabels(loadSkillKeys());

    // this.skills.onPointsAwarded((points, isBonus) => {
    //   this.pendingScorePoints = points;
    //   this.isPendingScoreBonus = isBonus;
    // });
    // this.skillBar.onSkillClick((skill) => this.tryExecuteSkill(skill));
    // this.skillBar.onAbilityClick((ability) => this.tryExecuteAbility(ability));
    // this.skillBar.attach(this.skills);

    this.mechanic.onEvent((event, data) => {
      if (event === 'phaseChange') {
        if (data === 'complete') this.endGame();
      }
      if (event === 'damageResolved') {
        this.recordPlayerFaults(data as DamageResolvedPayload);
      }
      this.npcAI?.onMechanicEvent(event, data);
    });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // private playActionFeedback() {
  //   this.player.playSkillSwing();
  //   const points = this.pendingScorePoints;
  //   this.pendingScorePoints = 0;
  //   const boss = this.arena.getCenterBoss();
  //   const isBonus = this.isPendingScoreBonus;
  //   this.isPendingScoreBonus = false;

  //   const playerPos = this.player.getPosition();
  //   const startPos = new THREE.Vector3(playerPos.x, playerPos.y + ORB_START_Y, playerPos.z);
  //   const endPos = getBossHitImpactPoint(boss, startPos);

  //   this.thunderBolt.shootbolt(startPos, endPos, () => {
  //     if (points > 0) {
  //       this.arena.vibrateBoss();
  //       this.gameContext.floatingCombatTextManager?.playFloatingCombatText(boss, points, isBonus ? 'bonus' : 'score');
  //     }
  //   });
  // }

  // private tryExecuteSkill(skill: SkillId) {
  //   if (!this.isPlaying || this.player.getIsDown()) return;
  //   if (this.skills.executeSkill(skill)) {
  //     // this.skillBar.flash(skill);
  //     this.playActionFeedback();
  //   }
  // }

  // private tryExecuteAbility(ability: AbilityId) {
  //   if (!this.isPlaying || this.player.getIsDown()) return;
  //   if (this.skills.executeAbility(ability)) {
  //     // this.skillBar.flashAbility(ability);
  //     this.playActionFeedback();
  //   }
  // }

  private startGame() {
    eventTimer.reset();
    this.playerRole = useGameStore.getState().playerRole;
    this.playerFaults = [];
    this.faultsClosed = false;
    this.skills.setAdvancedMode(useGameStore.getState().gameMode === 'advanced');
    // this.skillBar.setSkillBarVisible(true);
    // this.skillBar.setAdvancedVisible(advancedMode);

    this.inputManager = new InputManager({
      canvas: this.renderer.domElement,
      isLegacyMovement: useGameStore.getState().movementMode === 'legacy',
    });

    this.cameraTilt = loadTiltCamera();
    this.cameraDistance = loadCameraDistance();
    this.spawnCharacters(this.playerRole);
    this.isPlaying = true;
    this.gameContext.gameState.isPlaying = true;
    this.controlEnabled = true;
    this.inputManager.enable();
    this.runCountdown();
    useGameStore.setState({ gameState: 'playing', playerRole: this.playerRole });
  }

  private spawnCharacters(playerRole: PartyRoleName) {
    for (const r of ALL_ROLES) {
      const pos = DEFAULT_ROLE_POSITIONS[r];
      const char = new Character(r, { x: pos.x, y: 0, z: pos.z }, this.gameContext, r === playerRole);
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
    this.npcAI = new NpcStrategyAI(this.npcs, this.mechanic);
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

  private updatePlayer(ts: DOMHighResTimeStamp, dt: number, movement: Movement | null) {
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

    let moveSpeed = 0;
    let airVx = 0;
    let airVz = 0;
    let moveYaw = faceYaw;

    if (movement.moving) {
      // Movement moving is character based.
      moveSpeed = movement.moving.forward < 0 ? PC_BACKOFF_SPEED * dt : PC_MOVE_SPEED * dt;
      moveYaw = faceYaw + Math.atan2(movement.moving.left, movement.moving.forward);
      airVx = Math.sin(moveYaw) * moveSpeed;
      airVz = Math.cos(moveYaw) * moveSpeed;
    }

    if (movement.tryingJump) {
      if (this.player.isGrounded() && this.player.tryJump(airVx, airVz)) {
        playSfx('jump');
      }
    }
    if (this.player.isJumping()) {
      this.player.updateJump();
    } else if (movement.moving) {
      this.player.moveGlobal(airVx, airVz);
    }

    applyDeadZone([this.player]);
    if (this.player.getIsDown()) {
      this.skills.stop();
      this.faultsClosed = true;
    }
  }

  private updateCamera(movement: Movement | null) {
    if (!movement) return;

    if (movement.cameraRotationDeltaX) {
      this.cameraAngle.horizontal -= movement.cameraRotationDeltaX * CAMERA_ROTATION_SCALE;
    }

    if (movement.cameraRotationDeltaY) {
      this.cameraAngle.vertical = Math.max(
        0.1,
        Math.min(Math.PI / 2.5, this.cameraAngle.vertical + movement.cameraRotationDeltaY * CAMERA_ROTATION_SCALE)
      );
    }

    if (movement.cameraZoomDelta) {
      this.cameraTargetDistance = clampCameraDistance(
        this.cameraDistance + movement.cameraZoomDelta * CAMERA_ZOOM_STEP
      );
    }

    if (this.cameraDistance !== this.cameraTargetDistance) {
      this.cameraDistance = THREE.MathUtils.lerp(this.cameraDistance, this.cameraTargetDistance, CAMERA_ZOOM_LERP_FACTOR);
    }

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
    this.gameContext.camera.position.copy(this.camera.position);
    this.camera.lookAt(playerPos.x, focusY, playerPos.z);

    cameraContext.horizontalAngle = h;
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

    const { fault, closeRecording } = classifyPlayerFaults(
      payload,
      playerRole,
      pinkRoles,
      playerDownBefore,
      playerDownAfter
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
    this.skills.stop();
    this.arena.hideSafeHalfHighlight();

    if (this.player.getIsDown()) this.faultsClosed = true;

    useGameStore.getState().setGameState('gameover');

    // const stats = this.skills.getStats();
    // showResults(
    //   stats,
    //   this.player.getHp(),
    //   !this.player.getIsDown(),
    //   this.playerFaults
    // );
  }

  private animate(ts: DOMHighResTimeStamp) {
    requestAnimationFrame((ts) => this.animate(ts));

    gTimer.update(ts);
    const now = gTimer.getElapsed();

    if (!this.lastAnimationTime) {
      this.lastAnimationTime = ts;
      return;
    }

    const dt = (ts - this.lastAnimationTime) / 1000;
    this.lastAnimationTime = ts;

    if (this.isPlaying) {
      const movement = this.inputManager.update(ts, dt);
      this.eventTimer.update();
      this.skills.update(now, dt, movement);
      this.skills.updateRender(now);

      // const queued = this.skills.tick();
      // if (queued !== null) {
      //   if (queued.kind === 'skill') {
      //     this.skillBar.flash(queued.id);
      //   } else {
      //     this.skillBar.flashAbility(queued.id);
      //   }
      //   this.playActionFeedback();
      // }
      // this.skillBar.update();

      this.updatePlayer(ts, dt, movement);
      this.npcAI?.update();
      for (const char of this.allCharacters) {
        char.updateAnimation();
      }
      this.gameContext.projectileSystem?.update(now, dt);
      this.gameContext.projectileSystem?.updateRender(now, dt);
      applyDeadZone(this.npcs);
      this.updateCamera(movement);
    }

    this.gameContext.floatingCombatTextManager?.update();
    this.arena.update(dt);
    this.environment.update();
    this.mechanic.update();
    // this.scoreSystem.update();
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    // TODO: Implement destroy
    this.cleanUpCountdownListener();
  }
}
