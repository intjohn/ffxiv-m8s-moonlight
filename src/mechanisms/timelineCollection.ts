import { z } from 'zod';
import { type StrategyId } from './strategyCollection';

type TimelineEntry = {
  displayName: string;
  strategies: StrategyId[];
};

export const TIMELINES = {
  MDecay: {
    displayName: '千年風化',
    strategies: ['Game8', 'MMW'],
  },
  Moonlight: {
    displayName: '幻狼招來',
    strategies: ['Game8', 'MMW'],
  },
} as const satisfies Record<string, TimelineEntry>;

export type TimelineId = keyof typeof TIMELINES;

export const timelineIdSchema = z.enum(Object.keys(TIMELINES) as [TimelineId, ...TimelineId[]]);

export function getTimelineName(timelineId: TimelineId) {
  return TIMELINES[timelineId].displayName;
}
