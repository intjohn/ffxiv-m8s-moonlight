import { type TimelineOptionFields } from '@/mechanisms/defineTimeline';
import { options } from '@/i18n/locales/en/millennialDecay.json';

export const millennialDecayOptionDefs = options;

export type MillennialDecayOptions = TimelineOptionFields<typeof millennialDecayOptionDefs>;
