import * as THREE from 'three';
import {
  CARDINAL_POSITIONS,
  DANGER_ZONE_RADIUS,
  PINK_CIRCLE_RADIUS,
  type Cardinal,
  type SwordSide,
} from '../../constants.ts';
import { type PartyRoleName } from '@/party/partyRole';

const TH_SPREAD_ORDER: PartyRoleName[] = ['MT', 'H1', 'ST', 'H2'];
const DPS_SPREAD_ORDER: PartyRoleName[] = ['D3', 'D1', 'D2', 'D4'];

const MMW_TH_SPREAD_ORDER: PartyRoleName[] = ['H1', 'MT', 'ST', 'H2'];
const MMW_DPS_SPREAD_ORDER: PartyRoleName[] = ['D3', 'D1', 'D2', 'D4'];

const ANGLE_45 = Math.PI / 4;
const MMW_SPREAD_ANGLE_OFFSET = Math.PI / 180;
const MMW_SPREAD_RADIUS_OFFSET = 0.25;
const MMW_STACK_RADIUS_OFFSET = 1;

type QuarterPositions = {
  spreads: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  stack: THREE.Vector3;
};

export interface CloneData {
  cardinal: Cardinal;
  swordSide: SwordSide;
  spawnIndex: number;
}

export interface SafeHalfInfo {
  damagedNormal: THREE.Vector3;
  safeNormal: THREE.Vector3;
}

export function getClonePos(cardinal: Cardinal): THREE.Vector3 {
  const pos = CARDINAL_POSITIONS[cardinal];
  return new THREE.Vector3(pos.x, 0, pos.z);
}

export function getDamagedHalfNormal(clone: CloneData): THREE.Vector3 {
  const pos = CARDINAL_POSITIONS[clone.cardinal];
  const forward = new THREE.Vector3(-pos.x, 0, -pos.z).normalize();
  const left = new THREE.Vector3(-forward.z, 0, forward.x);
  return clone.swordSide === 'left' ? left : left.clone().negate();
}

export function getSafeHalfFromCleave(clone: CloneData): SafeHalfInfo {
  const damaged = getDamagedHalfNormal(clone);
  return {
    damagedNormal: damaged.clone(),
    safeNormal: damaged.clone().negate(),
  };
}

export function isInDamagedHalf(position: THREE.Vector3, damagedNormal: THREE.Vector3): boolean {
  return position.dot(damagedNormal) > 0;
}

export function getSpreadOrder(role: PartyRoleName): PartyRoleName[] {
  const isDps = role.startsWith('D');
  return isDps ? [...DPS_SPREAD_ORDER] : [...TH_SPREAD_ORDER];
}

export function computeHalfSpreadPosition(
  role: PartyRoleName,
  safeNormal: THREE.Vector3,
): THREE.Vector3 {
  const order = getSpreadOrder(role);
  const index = order.indexOf(role);

  const arcSpan = Math.PI * 0.85;
  const startAngle = Math.atan2(safeNormal.x, safeNormal.z) - arcSpan / 2;
  const angle = startAngle + (arcSpan / (order.length - 1)) * index;

  const radius = DANGER_ZONE_RADIUS - 1.5;
  return new THREE.Vector3(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
}

function getQuarterPositions(safeQuarter: THREE.Vector3): QuarterPositions {
  const safeAngle = Math.atan2(safeQuarter.x, safeQuarter.z);
  const leftEdgeAngle = safeAngle - ANGLE_45 + MMW_SPREAD_ANGLE_OFFSET;
  const rightEdgeAngle = safeAngle + ANGLE_45 - MMW_SPREAD_ANGLE_OFFSET;

  const leftEdgeNormal = new THREE.Vector3(Math.sin(leftEdgeAngle), 0, Math.cos(leftEdgeAngle));
  const rightEdgeNormal = new THREE.Vector3(Math.sin(rightEdgeAngle), 0, Math.cos(rightEdgeAngle));

  const farRadius = DANGER_ZONE_RADIUS - MMW_SPREAD_RADIUS_OFFSET;
  const nearRadius = farRadius - PINK_CIRCLE_RADIUS - 0.5;
  const stackRadius = DANGER_ZONE_RADIUS - MMW_STACK_RADIUS_OFFSET;

  const stackPosition = safeQuarter.clone().multiplyScalar(stackRadius);

  return {
    spreads: [
      leftEdgeNormal.clone().multiplyScalar(farRadius),
      leftEdgeNormal.clone().multiplyScalar(nearRadius),
      rightEdgeNormal.clone().multiplyScalar(nearRadius),
      rightEdgeNormal.clone().multiplyScalar(farRadius),
    ],
    stack: stackPosition,
  };
}

export function computeQuarterSpreadPosition(
  role: PartyRoleName,
  safeQuarter: THREE.Vector3,
): THREE.Vector3 {
  const positions = getQuarterPositions(safeQuarter);
  const order = role.startsWith('D') ? MMW_DPS_SPREAD_ORDER : MMW_TH_SPREAD_ORDER;
  const index = order.indexOf(role);
  return positions.spreads[index];
}

export function computeQuarterStackPosition(safeQuarter: THREE.Vector3): THREE.Vector3 {
  const positions = getQuarterPositions(safeQuarter);
  return positions.stack;
}

export function getCardinalIndex(cardinal: Cardinal): number {
  const map: Record<Cardinal, number> = { N: 0, E: 1, S: 2, W: 3 };
  return map[cardinal];
}

export function getCardinalFromIndex(index: number): Cardinal {
  const cardinals: Cardinal[] = ['N', 'E', 'S', 'W'];
  return cardinals[((index % 4) + 4) % 4];
}
