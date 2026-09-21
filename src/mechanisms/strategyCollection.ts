import { z } from 'zod';

export const STRATEGIES = {
  Game8: {
    displayName: 'Game8',
  },
  MMW: {
    displayName: 'MMW',
  },
} as const satisfies Record<string, { displayName: string }>;

export type StrategyId = keyof typeof STRATEGIES;

export const strategyIdSchema = z.enum(Object.keys(STRATEGIES) as [StrategyId, ...StrategyId[]]);
