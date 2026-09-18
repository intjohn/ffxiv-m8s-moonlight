import { type PartyRoleName } from '@/party/partyRole';
import { GenericEventSystem } from '@/utils/genericEventSystem';
import { type DamageEvent } from './damage';

export interface CloneSpawnedData {
  index: number;
  safeNormal: {
    x: number;
    z: number;
  };
}

export interface PatchAssignedData {
  spreadRoles: PartyRoleName[];
  stackRole: PartyRoleName | null;
}

export interface PatchDamageResolvedData {
  events: DamageEvent[];
  stackInRange?: string[];
}

export interface CleaveDamageResolvedData {
  index: number;
  events: DamageEvent[];
}

export interface BeckonMoonlightEventMap {
  cloneSpawned: CloneSpawnedData;
  patch1Assigned: PatchAssignedData;
  patch2Assigned: PatchAssignedData;
  patch1DamageResolved: PatchDamageResolvedData;
  patch2DamageResolved: PatchDamageResolvedData;
  cleaveDamageResolved: CleaveDamageResolvedData;
}

export class BeckonMoonlightEventSystem extends GenericEventSystem<BeckonMoonlightEventMap> {}
