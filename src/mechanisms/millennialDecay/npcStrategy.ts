import { PartyRoleName } from '@/party/partyRole';
import { MillennialDecayEventSystem } from './millennialDecayEvents';
import { Character } from '@/character/character';
import { AOE_WIDTH } from './lineWolfHeads';
import { ARENA_RADIUS, ARENA_DEADZONE_RADIUS } from '@/scene/arena';
import { KNOCKBACK_RADIUS } from './knockBackFromBoss';
import * as THREE from 'three';
import { NPC_MOVE_SPEED } from '@/constants';
import { logicTicker } from '@/ticker/ticker';
import { AOE_RADIUS as CIRCLE_AOE_RADIUS } from './pick4Aoe';
import {
  GAME8_ROLE_STRATEGY,
  GAME8_DPS_TOWER_ORDER,
  GAME8_TH_TOWER_ORDER,
  MMW_ROLE_STRATEGY,
  MMW_DPS_TOWER_ORDER,
  MMW_TH_TOWER_ORDER,
  type MillennialDecayStrategy,
  type RoleStrategy,
} from './strategies';

type StrategyData = {
  roleStrategy: Record<PartyRoleName, RoleStrategy>;
  dpsTowerOrder: PartyRoleName[];
  thTowerOrder: PartyRoleName[];
};

type NpcState = {
  character: Character;
  target: THREE.Vector3 | null;
  towerPosition: THREE.Vector3 | null;
};

const STRATEGY_MAP = {
  game8: {
    roleStrategy: GAME8_ROLE_STRATEGY,
    dpsTowerOrder: GAME8_DPS_TOWER_ORDER,
    thTowerOrder: GAME8_TH_TOWER_ORDER,
  },
  mmw: {
    roleStrategy: MMW_ROLE_STRATEGY,
    dpsTowerOrder: MMW_DPS_TOWER_ORDER,
    thTowerOrder: MMW_TH_TOWER_ORDER,
  },
} as const satisfies Record<MillennialDecayStrategy, StrategyData>;

const AOE_OFFSET = Math.PI / 2 - Math.PI / 6; // 30 degrees from the Z axis
const NON_AOE_OFFSET = Math.PI / 60; // 3 degrees from the X axis
const KNOCKBACK_STANDBY_DISTANCE = (ARENA_RADIUS - KNOCKBACK_RADIUS) * 0.5;
const LEADING_WAY_ANGLE_OFFSET = Math.PI / 4; // 45 degrees from the line AOE safe angle
const COUNT_LINES_BEFORE_AOE_BURST = 3;

function getKnockbackTarget(
  role: PartyRoleName,
  isAssignedAoe: boolean,
  strategy: MillennialDecayStrategy,
): THREE.Vector3 {
  const { roleStrategy } = STRATEGY_MAP[strategy];
  const { startsInWest, spreadsToNorth } = roleStrategy[role];
  let angle = startsInWest ? -Math.PI / 2 : Math.PI / 2;
  const offset = isAssignedAoe ? AOE_OFFSET : NON_AOE_OFFSET;
  angle += startsInWest === spreadsToNorth ? -offset : offset;
  return new THREE.Vector3(
    Math.sin(angle) * KNOCKBACK_STANDBY_DISTANCE,
    0,
    Math.cos(angle) * KNOCKBACK_STANDBY_DISTANCE,
  );
}

function getRoundingTarget(
  role: PartyRoleName,
  isAssignedAoe: boolean,
  isLineAttackClockwise: boolean,
  lineAoeWestSafeAngle: number,
  lineAoeEastSafeAngle: number,
  lineAoeIndex: number,
  strategy: MillennialDecayStrategy,
): THREE.Vector3 {
  const { roleStrategy } = STRATEGY_MAP[strategy];
  const { startsInWest, leadsTheWay } = roleStrategy[role];
  let angle = startsInWest === isLineAttackClockwise ? Math.PI : 0;
  let distance = ARENA_DEADZONE_RADIUS - 0.1;
  if (isAssignedAoe) {
    if (leadsTheWay) {
      distance = distance - CIRCLE_AOE_RADIUS - 0.1;
      angle =
        (startsInWest ? lineAoeWestSafeAngle : lineAoeEastSafeAngle) +
        (isLineAttackClockwise ? -LEADING_WAY_ANGLE_OFFSET : LEADING_WAY_ANGLE_OFFSET);
    }
  } else {
    // const isTailing = (startsInWest === isLineAttackClockwise) !== spreadsToNorth;
    const narrowDistance = AOE_WIDTH * 0.5 + 0.1;
    const safeAngle = startsInWest ? lineAoeWestSafeAngle : lineAoeEastSafeAngle;
    if (lineAoeIndex < COUNT_LINES_BEFORE_AOE_BURST) {
      distance =
        narrowDistance +
        ((COUNT_LINES_BEFORE_AOE_BURST - lineAoeIndex) *
          (ARENA_DEADZONE_RADIUS - 0.1 - narrowDistance)) /
          (COUNT_LINES_BEFORE_AOE_BURST + 1);
      const angleOffset = (Math.PI / 12) * (COUNT_LINES_BEFORE_AOE_BURST - lineAoeIndex);
      angle = safeAngle + (isLineAttackClockwise ? angleOffset : -angleOffset);
    } else {
      distance = narrowDistance;
      angle = safeAngle;
    }
  }
  return new THREE.Vector3(Math.sin(angle) * distance, 0, Math.cos(angle) * distance);
}

function getTetheredKnockbackTarget(wolfHeadX: number, wolfHeadZ: number): THREE.Vector3 {
  return new THREE.Vector3(-wolfHeadX, 0, -wolfHeadZ)
    .normalize()
    .multiplyScalar(KNOCKBACK_STANDBY_DISTANCE);
}

function getTowerPosition(
  role: PartyRoleName,
  towerPositions: { x: number; z: number }[],
  strategy: MillennialDecayStrategy,
): THREE.Vector3 | null {
  const { dpsTowerOrder, thTowerOrder } = STRATEGY_MAP[strategy];
  const towerIndex = (role.startsWith('D') ? dpsTowerOrder : thTowerOrder).indexOf(role);
  return towerPositions[towerIndex]
    ? new THREE.Vector3(towerPositions[towerIndex].x, 0, towerPositions[towerIndex].z)
    : null;
}

function getTowerKockbackTarget(towerPosition: THREE.Vector3): THREE.Vector3 {
  return towerPosition.clone().normalize().multiplyScalar(KNOCKBACK_STANDBY_DISTANCE);
}

export class NpcStrategy {
  private npcs: NpcState[] = [];

  // Default counter-clockwise
  private lineAoeAngleStep: number = Math.PI / 5;
  private patch1AoeTargets: Character[] = [];
  private lineAoeWestSafeAngle: number = -Math.PI / 2;
  private lineAoeEastSafeAngle: number = Math.PI / 2;
  private lineAoeIndex: number = 0;

  private eventListenerCleaners: (() => void)[] = [];
  private cleanupLogicUpdate: (() => void) | null = null;

  constructor(
    npcs: Character[],
    private timelineEvents: MillennialDecayEventSystem,
    private strategy: MillennialDecayStrategy,
  ) {
    this.npcs = npcs.map(npc => ({ character: npc, target: null, towerPosition: null }));
  }

  start() {
    // Reset states
    this.lineAoeWestSafeAngle = -Math.PI / 2;
    this.lineAoeEastSafeAngle = Math.PI / 2;
    this.lineAoeIndex = 0;
    this.npcs.forEach(npc => {
      npc.target = null;
      npc.towerPosition = null;
    });

    if (this.eventListenerCleaners.length) return;
    this.connectEvents();
    this.cleanupLogicUpdate = logicTicker.add(({ delta }) => this.updateNpcMovement(delta));
  }

  stop() {
    for (const cleaner of this.eventListenerCleaners) {
      cleaner();
    }
    this.eventListenerCleaners = [];
    if (this.cleanupLogicUpdate) {
      this.cleanupLogicUpdate();
      this.cleanupLogicUpdate = null;
    }
  }

  private connectEvents() {
    // Record the line attack rotation direction
    this.eventListenerCleaners.push(
      this.timelineEvents.on('lineWolfHeadStarted', ({ clockwise }) => {
        this.lineAoeAngleStep = clockwise ? -Math.PI / 5 : Math.PI / 5;
      }),
    );
    // Prepare NPCs for the wave 1 knockback
    this.eventListenerCleaners.push(
      this.timelineEvents.on('patch1AoeAssigned', ({ targets }) => {
        this.patch1AoeTargets = targets;
        for (const npc of this.npcs) {
          npc.target = getKnockbackTarget(
            npc.character.getRole(),
            targets.includes(npc.character),
            this.strategy,
          );
        }
      }),
    );
    // Avoids during the line attack rotation
    this.eventListenerCleaners.push(
      this.timelineEvents.on('lineAoeResolved', () => {
        this.lineAoeWestSafeAngle += this.lineAoeAngleStep;
        this.lineAoeEastSafeAngle += this.lineAoeAngleStep;
        for (const npc of this.npcs) {
          npc.target = getRoundingTarget(
            npc.character.getRole(),
            !this.patch1AoeTargets.includes(npc.character),
            this.lineAoeAngleStep < 0,
            this.lineAoeWestSafeAngle,
            this.lineAoeEastSafeAngle,
            this.lineAoeIndex,
            this.strategy,
          );
        }
        this.lineAoeIndex++;
      }),
    );
    // Prepare NPCs for the wave 2 knockback
    this.eventListenerCleaners.push(
      this.timelineEvents.on('pizzaTowerStarted', ({ tetherTargets, towerPositions }) => {
        for (const npc of this.npcs) {
          const tethering = tetherTargets.find(t => t.character === npc.character);
          if (tethering) {
            npc.target = getTetheredKnockbackTarget(tethering.wolfHeadX, tethering.wolfHeadZ);
          } else {
            const towerPosition = getTowerPosition(
              npc.character.getRole(),
              towerPositions,
              this.strategy,
            );
            if (towerPosition) {
              npc.target = getTowerKockbackTarget(towerPosition);
              npc.towerPosition = towerPosition;
            }
          }
        }
      }),
    );
    // Move NPCs to step the towers
    this.eventListenerCleaners.push(
      this.timelineEvents.on('wave2KockbackStarted', () => {
        for (const npc of this.npcs) {
          if (npc.towerPosition) {
            npc.target = npc.towerPosition;
          }
        }
      }),
    );
  }

  private updateNpcMovement(dt: number) {
    for (const npc of this.npcs) {
      if (npc.character.getIsDown()) continue;

      if (npc.character.isKnockingBack()) {
        npc.character.update(dt);
        continue;
      }

      if (npc.target) {
        if (npc.character.moveToward(npc.target, NPC_MOVE_SPEED)) npc.target = null;
        npc.character.update(dt);
      }
    }
  }
}
