import {
  getRoleStrategy,
  MillennialDecayStrategy,
  type RoleStrategy,
} from '@/mechanisms/millennialDecay/strategies';
import { DPS_ROLES, TANK_HEALER_ROLES, type PartyRoleName } from '@/party/partyRole';

export type PositionCondition = Partial<RoleStrategy>;

function matchCondition(condition: PositionCondition, roleStrategy: RoleStrategy): boolean {
  return Object.entries(condition).every(
    ([key, value]) => roleStrategy[key as keyof RoleStrategy] === value,
  );
}

export function getSameGroupRoles(
  role: PartyRoleName,
  options?: {
    positionConditions: PositionCondition[];
    strategy: MillennialDecayStrategy;
  },
): PartyRoleName[] {
  const roles = role.startsWith('D') ? DPS_ROLES : TANK_HEALER_ROLES;

  if (!options) return roles;

  const { positionConditions, strategy } = options;

  if (roles.length !== positionConditions.length) return roles;

  const unusedRoles = new Set<PartyRoleName>(roles);
  const filledPositions = new Set<number>();

  const ret = [...roles];

  for (let i = 0; i < roles.length; i++) {
    const role = roles[i];
    const roleStrategy = getRoleStrategy(role, strategy);
    let foundPosition = -1;

    for (let j = 0; j < positionConditions.length; j++) {
      if (filledPositions.has(j)) continue;

      const condition = positionConditions[j];
      if (matchCondition(condition, roleStrategy)) {
        foundPosition = j;
        break;
      }
    }

    if (foundPosition !== -1) {
      ret[foundPosition] = role;
      filledPositions.add(foundPosition);
      unusedRoles.delete(role);
    }
  }

  const remainingRoles = Array.from(unusedRoles);
  for (let i = 0; i < ret.length; i++) {
    if (filledPositions.has(i)) continue;
    ret[i] = remainingRoles.shift()!;
  }

  return ret;
}
