import { z } from 'zod';
import { options as mDecayOptions } from '@/i18n/locales/en/millennialDecay.json';
import { options as mLightOptions } from '@/i18n/locales/en/beckonMoonlight.json';
import { TimelineId } from './timelineCollection';

function zEnumFromLabels<K extends string>(labels: Record<K, string>) {
  const keys = Object.keys(labels) as [K, ...K[]];
  return z.enum(keys);
}

export function zObjectFromOptions<T extends Record<string, { labels: Record<string, string> }>>(
  obj: T,
) {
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

export const millennialDecayOptionsSchema = zObjectFromOptions(mDecayOptions);
export type MillennialDecayOptions = z.infer<typeof millennialDecayOptionsSchema>;

export const beckonMoonlightOptionsSchema = zObjectFromOptions(mLightOptions);
export type BeckonMoonlightOptions = z.infer<typeof beckonMoonlightOptionsSchema>;

export const TIMELINE_OPTION_DEFS = {
  MDecay: mDecayOptions,
  Moonlight: mLightOptions,
} as const;

export const TIMELINE_I18N_NS = {
  MDecay: 'millennialDecay',
  Moonlight: 'beckonMoonlight',
} as const satisfies Record<TimelineId, string>;

export const timelineOptionsSchema = z.object({
  MDecay: millennialDecayOptionsSchema.optional(),
  Moonlight: beckonMoonlightOptionsSchema.optional(),
});

export type TimelineOptions = z.infer<typeof timelineOptionsSchema>;

export type TimelineOptionsFor<T extends TimelineId> = TimelineOptions[T];
