import { PartyRoleName } from '@/party/partyRole';

export type MillennialDecayStrategy = 'game8' | 'mmw';

export type RoleStrategy = {
  startsInWest: boolean;
  spreadsToNorth: boolean;
  leadsTheWay: boolean;
};

export const GAME8_ROLE_STRATEGY = {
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

export const MMW_ROLE_STRATEGY = {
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
export const GAME8_TH_TOWER_ORDER: PartyRoleName[] = ['ST', 'H2', 'MT', 'H1'] as const;
export const GAME8_DPS_TOWER_ORDER: PartyRoleName[] = ['D2', 'D4', 'D3', 'D1'] as const;
export const MMW_TH_TOWER_ORDER: PartyRoleName[] = ['H2', 'ST', 'MT', 'H1'] as const;
export const MMW_DPS_TOWER_ORDER: PartyRoleName[] = GAME8_DPS_TOWER_ORDER;
