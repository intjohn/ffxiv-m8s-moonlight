import { type Character } from '@/character/character';
import { type FaultManager } from '@/faults/faultManager';
import { type Arena } from '@/scene/arena';
import { type Timeline } from '@/types/timeline';
import { z } from 'zod';
import * as THREE from 'three';
import { type StrategyId } from './strategyCollection';

type OptionDef = { labels: Record<string, string> };
type OptionDefs = Record<string, OptionDef>;

function zEnumFromLabels<K extends string>(labels: Record<K, string>) {
  const keys = Object.keys(labels) as [K, ...K[]];
  return z.enum(keys);
}

export function zObjectFromOptionDefs<T extends OptionDefs>(obj: T) {
  return z.object(
    Object.fromEntries(
      Object.entries(obj).map(([key, value]) => [
        key as keyof T,
        zEnumFromLabels(value.labels).optional(),
      ]),
    ) as {
      [K in keyof T]: z.ZodOptional<
        ReturnType<typeof zEnumFromLabels<keyof T[K]['labels'] & string>>
      >;
    },
  );
}

export type TimelineOptionFields<T extends OptionDefs> = z.infer<
  ReturnType<typeof zObjectFromOptionDefs<T>>
>;

export type TimelineCreateArgs<Options> = {
  strategyId?: StrategyId;
  faultManager?: FaultManager;
  timelineOptions?: Options;
};

export function defineTimeline<
  const Id extends string,
  const DisplayName extends string,
  const I18nNs extends string,
  const Strategies extends readonly StrategyId[],
  const OptionsFromI18n extends OptionDefs,
>(def: {
  id: Id;
  displayName: DisplayName;
  i18nNs: I18nNs;
  strategies: Strategies;
  optionDefs: OptionsFromI18n;
  create: (
    scene: THREE.Scene,
    characters: Character[],
    arena: Arena,
    args: TimelineCreateArgs<TimelineOptionFields<OptionsFromI18n>>,
  ) => Timeline;
}) {
  return def;
}
