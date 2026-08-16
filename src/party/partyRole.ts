import { CHARACTER_COLOR_BLUE, CHARACTER_COLOR_GREEN } from '@/constants';
import { CHARACTER_COLOR_RED } from '@/constants';
import { z } from 'zod';

const partyRoleSchema = z.enum(['MT', 'ST', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4']);
export type PartyRoleName = z.infer<typeof partyRoleSchema>;

export const partyRoleCatchSchema = partyRoleSchema.catch(ctx => {
  console.error(ctx.issues);
  return 'MT';
});

export const ALL_ROLES = partyRoleSchema.options;

const dpsRoleSchema = partyRoleSchema.extract(['D1', 'D2', 'D3', 'D4']);
export const DPS_ROLES = dpsRoleSchema.options;

const tankHealerRoleSchema = partyRoleSchema.extract(['MT', 'ST', 'H1', 'H2']);
export const TANK_HEALER_ROLES = tankHealerRoleSchema.options;

type PartyRoleMetadata = {
  description: string;
  color: number;
};

export const PARTY_ROLES = {
  MT: { description: 'Main Tank', color: CHARACTER_COLOR_BLUE },
  ST: { description: 'Sub Tank', color: CHARACTER_COLOR_BLUE },
  H1: { description: 'Healer 1', color: CHARACTER_COLOR_GREEN },
  H2: { description: 'Healer 2', color: CHARACTER_COLOR_GREEN },
  D1: { description: 'DPS 1', color: CHARACTER_COLOR_RED },
  D2: { description: 'DPS 2', color: CHARACTER_COLOR_RED },
  D3: { description: 'DPS 3', color: CHARACTER_COLOR_RED },
  D4: { description: 'DPS 4', color: CHARACTER_COLOR_RED },
} as const satisfies Record<PartyRoleName, PartyRoleMetadata>;
