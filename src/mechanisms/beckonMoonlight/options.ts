import { type TimelineOptionFields } from '@/mechanisms/defineTimeline';
import { options } from '@/i18n/locales/en/beckonMoonlight.json';

export const beckonMoonlightOptionDefs = options;

export type BeckonMoonlightOptions = TimelineOptionFields<typeof beckonMoonlightOptionDefs>;
