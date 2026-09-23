import { PartyRoleName } from '@/party/partyRole';

export const MILLENNIAL_DECAY_STRATEGY_IDS = ['Game8', 'MMW'] as const;

export type MillennialDecayStrategy = (typeof MILLENNIAL_DECAY_STRATEGY_IDS)[number];

export type RoleStrategy = {
  startsInWest: boolean;
  spreadsToNorth: boolean;
  leadsTheWay: boolean;
};

const GAME8_ROLE_STRATEGY = {
  MT: {
    startsInWest: true,
    spreadsToNorth: true,
    leadsTheWay: true,
  },
  ST: {
    startsInWest: false,
    spreadsToNorth: false,
    leadsTheWay: true,
  },
  H1: {
    startsInWest: true,
    spreadsToNorth: false,
    leadsTheWay: false,
  },
  H2: {
    startsInWest: false,
    spreadsToNorth: true,
    leadsTheWay: false,
  },
  D1: {
    startsInWest: true,
    spreadsToNorth: false,
    leadsTheWay: true,
  },
  D2: {
    startsInWest: false,
    spreadsToNorth: false,
    leadsTheWay: true,
  },
  D3: {
    startsInWest: true,
    spreadsToNorth: true,
    leadsTheWay: false,
  },
  D4: {
    startsInWest: false,
    spreadsToNorth: true,
    leadsTheWay: false,
  },
} as const satisfies Record<PartyRoleName, RoleStrategy>;

const MMW_ROLE_STRATEGY = {
  ...GAME8_ROLE_STRATEGY,
  ST: {
    startsInWest: false,
    spreadsToNorth: true,
    leadsTheWay: true,
  },
  H2: {
    startsInWest: false,
    spreadsToNorth: false,
    leadsTheWay: false,
  },
} as const satisfies Record<PartyRoleName, RoleStrategy>;

// From the south in counter-clockwise order
const GAME8_TH_TOWER_ORDER: PartyRoleName[] = ['ST', 'H2', 'MT', 'H1'] as const;
const GAME8_DPS_TOWER_ORDER: PartyRoleName[] = ['D2', 'D4', 'D3', 'D1'] as const;
const MMW_TH_TOWER_ORDER: PartyRoleName[] = ['H2', 'ST', 'MT', 'H1'] as const;
const MMW_DPS_TOWER_ORDER: PartyRoleName[] = GAME8_DPS_TOWER_ORDER;

type StrategyData = {
  roleStrategy: Record<PartyRoleName, RoleStrategy>;
  dpsTowerOrder: PartyRoleName[];
  thTowerOrder: PartyRoleName[];
};

const STRATEGY_MAP = {
  Game8: {
    roleStrategy: GAME8_ROLE_STRATEGY,
    dpsTowerOrder: GAME8_DPS_TOWER_ORDER,
    thTowerOrder: GAME8_TH_TOWER_ORDER,
  },
  MMW: {
    roleStrategy: MMW_ROLE_STRATEGY,
    dpsTowerOrder: MMW_DPS_TOWER_ORDER,
    thTowerOrder: MMW_TH_TOWER_ORDER,
  },
} as const satisfies Record<MillennialDecayStrategy, StrategyData>;

export function getRoleStrategy(
  role: PartyRoleName,
  strategy: MillennialDecayStrategy,
): RoleStrategy {
  return STRATEGY_MAP[strategy].roleStrategy[role];
}

export function getTowerInChargePosition(
  role: PartyRoleName,
  towerPositions: { x: number; z: number }[],
  strategy: MillennialDecayStrategy,
): { x: number; z: number } | null {
  const dpsTowerOrder = STRATEGY_MAP[strategy].dpsTowerOrder;
  const thTowerOrder = STRATEGY_MAP[strategy].thTowerOrder;
  const towerIndex = (role.startsWith('D') ? dpsTowerOrder : thTowerOrder).indexOf(role);
  return towerPositions[towerIndex] ?? null;
}
