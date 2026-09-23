import { type Character } from '@/character/character';
import { type FaultManager } from '@/faults/faultManager';
import { type Arena } from '@/scene/arena';
import { type Timeline } from '@/types/timeline';
import { z } from 'zod';
import * as THREE from 'three';
import { beckonMoonlight } from './beckonMoonlight/beckonMoonlight';
import { zObjectFromOptionDefs } from './defineTimeline';
import { millennialDecay } from './millennialDecay/millennialDecayTimeline';
import { type StrategyId } from './strategyCollection';

// Add new timeline here
const TIMELINE_DEFS = {
  MDecay: millennialDecay,
  Moonlight: beckonMoonlight,
} as const;

export type TimelineId = keyof typeof TIMELINE_DEFS;

export const timelineIdSchema = z.enum(Object.keys(TIMELINE_DEFS) as [TimelineId, ...TimelineId[]]);

export function getTimelineIdList(): [TimelineId, ...TimelineId[]] {
  return Object.keys(TIMELINE_DEFS) as [TimelineId, ...TimelineId[]];
}

export function getTimelineName(timelineId: TimelineId) {
  return TIMELINE_DEFS[timelineId].displayName;
}

export function getTimelineOptionDefs(timelineId: TimelineId) {
  return TIMELINE_DEFS[timelineId].optionDefs;
}

export function getTimelineI18nNs(timelineId: TimelineId) {
  return TIMELINE_DEFS[timelineId].i18nNs;
}

export const timelineOptionsSchema = z.object(
  Object.fromEntries(
    Object.entries(TIMELINE_DEFS).map(([timelineId, timeline]) => [
      timelineId,
      zObjectFromOptionDefs(timeline.optionDefs).optional(),
    ]),
  ) as {
    [Item in TimelineId]: z.ZodOptional<
      ReturnType<typeof zObjectFromOptionDefs<(typeof TIMELINE_DEFS)[Item]['optionDefs']>>
    >;
  },
);

export type TimelineOptions = z.infer<typeof timelineOptionsSchema>;

type TimelineFactoryOptions<T extends TimelineId> = {
  strategyId?: StrategyId;
  faultManager?: FaultManager;
  timelineOptions?: TimelineOptions[T];
};

export function createTimeline<T extends TimelineId>(
  scene: THREE.Scene,
  characters: Character[],
  arena: Arena,
  timelineId: T,
  options: TimelineFactoryOptions<T> = {},
): Timeline {
  const factory = TIMELINE_DEFS[timelineId].create;
  return factory(scene, characters, arena, options);
}
