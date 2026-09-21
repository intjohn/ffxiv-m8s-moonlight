import { z } from 'zod';

export const m8sTimelineSchema = z.enum(['MDecay', 'Moonlight']);
export type M8sTimeline = z.infer<typeof m8sTimelineSchema>;

export const M8S_TIMELINES = ['Moonlight', 'MDecay'] as const satisfies readonly M8sTimeline[];

export function getTimelineName(timeline: M8sTimeline) {
  return {
    MDecay: '千年風化',
    Moonlight: '幻狼招來',
  }[timeline];
}
