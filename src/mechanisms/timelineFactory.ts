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

export interface TimelineFactoryOptions {
  strategyId?: StrategyId;
  faultManager?: FaultManager;
}

export function createTimeline(
  scene: THREE.Scene,
  characters: Character[],
  arena: Arena,
  timelineId: TimelineId,
  options: TimelineFactoryOptions = {},
): Timeline {
  const { strategyId, faultManager } = options;
  if (timelineId === 'MDecay') {
    return new MillennialDecayTimeline(
      scene,
      characters,
      arena,
      strategyId ?? 'Game8',
      faultManager,
    );
  }
  const npcs = characters.filter(c => !c.getIsPlayer());
  const moonlightStrategy = new NpcStrategyAI(npcs, strategyId ?? 'Game8');
  return new BeckonMoonlightMechanic(scene, characters, moonlightStrategy);
}
