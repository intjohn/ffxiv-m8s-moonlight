import { type Character } from '@/character/character';
import { type Arena } from '@/scene/arena';
import { type StrategyId } from './strategyCollection';
import * as THREE from 'three';
import { Timeline } from '@/types/timeline';
import { TimelineId } from './timelineCollection';
import { MillennialDecayTimeline } from './millennialDecay/millennialDecayTimeline';
import { FaultManager } from '@/faults/faultManager';
import { NpcStrategyAI } from './beckonMoonlight/npcStrategy';
import { BeckonMoonlightMechanic } from './beckonMoonlight/beckonMoonlight';
import { TimelineOptionsFor } from './timelineOptions';

type TimelineCommonOptions = {
  strategyId?: StrategyId;
  faultManager?: FaultManager;
};

export type TimelineFactoryOptions<T extends TimelineId> = TimelineCommonOptions & {
  timelineOptions?: TimelineOptionsFor<T>;
};

const TIMELINE_FACTORIES: {
  [K in TimelineId]: (
    scene: THREE.Scene,
    characters: Character[],
    arena: Arena,
    options: TimelineFactoryOptions<K>,
  ) => Timeline;
} = {
  MDecay: (
    scene: THREE.Scene,
    characters: Character[],
    arena: Arena,
    { strategyId, faultManager, timelineOptions },
  ) =>
    new MillennialDecayTimeline(
      scene,
      characters,
      arena,
      strategyId ?? 'Game8',
      faultManager,
      timelineOptions,
    ),
  Moonlight: (
    scene: THREE.Scene,
    characters: Character[],
    _arena: Arena,
    { strategyId, timelineOptions },
  ) => {
    const npcs = characters.filter(c => !c.getIsPlayer());
    const moonlightStrategy = new NpcStrategyAI(npcs, strategyId ?? 'Game8');
    return new BeckonMoonlightMechanic(scene, characters, moonlightStrategy, timelineOptions);
  },
};

export function createTimeline<T extends TimelineId>(
  scene: THREE.Scene,
  characters: Character[],
  arena: Arena,
  timelineId: T,
  options: TimelineFactoryOptions<T> = {},
): Timeline {
  return TIMELINE_FACTORIES[timelineId](scene, characters, arena, options);
}
