import { Character } from '@/character/character';
import { GenericEventSystem } from '@/utils/genericEventSystem';

export interface LineWolfHeadStartedData {
  clockwise: boolean;
}

export interface AoeAssignedData {
  targets: Character[];
}

export interface LineAoeResolvedData {
  index: number;
  targets: Character[];
}

export interface PizzaTowerStartedData {
  tetherTargets: { character: Character; wolfHeadX: number; wolfHeadZ: number }[];
  towerPositions: { x: number; z: number }[];
  isTowerDiagonal: boolean;
}

export interface PizzaTowerResolvedData {
  index: number;
  stepped: Character[];
  towerPosition: { x: number; z: number };
}

export interface AssignedAoeDamageData {
  source: Character;
  targets: Character[];
}

export interface PizzaDamageData {
  tetheredTarget: Character | null;
  damageTargets: Character[];
  isEnhanced: boolean;
}

export interface MillennialDecayEventMap {
  lineWolfHeadStarted: LineWolfHeadStartedData;
  patch1AoeAssigned: AoeAssignedData;
  patch1AoeResolved: [];
  patch1AoeDamaged: AssignedAoeDamageData;
  patch2AoeDamaged: AssignedAoeDamageData;
  lineAoeResolved: LineAoeResolvedData;
  patch2AoeAssigned: AoeAssignedData;
  pizzaTowerStarted: PizzaTowerStartedData;
  pizzaTowerResolved: PizzaTowerResolvedData;
  wave2KockbackStarted: [];
  pizzaDamaged: PizzaDamageData;
}

export class MillennialDecayEventSystem extends GenericEventSystem<MillennialDecayEventMap> {}
