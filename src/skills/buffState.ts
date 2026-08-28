type BuffType = 'moveSpeed';

export type BuffState = {
  type: BuffType;
  durationSec: number;
  value: number;
  label: string;
  svgFilename: string;
};

export const BUFF_STATE_METADATA = {
  sprint: {
    type: 'moveSpeed',
    durationSec: 10,
    value: 1.5,
    label: '疾跑',
    svgFilename: 'run.svg',
  },
} as const satisfies Record<string, BuffState>;

export type BuffStateName = keyof typeof BUFF_STATE_METADATA;
