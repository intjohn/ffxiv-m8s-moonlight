import clsx from 'clsx';

import RoleCircle, { SMALL_R, STROKE, STROKE_WIDTH } from './RoleCircle';
import styles from './hint.module.css';
import { type PositionHintProps } from './types';
import { getSameGroupRoles, PositionCondition } from './getSameGroupRoles';

const OUTER_R = 110;
const GAP = 64;
const PAD = 48;
const CARDINAL_SLOT_R = OUTER_R - SMALL_R - 4;
const CORNER_OFFSET = 55;

const LEFT_CX = PAD + OUTER_R;
const RIGHT_CX = LEFT_CX + OUTER_R + GAP + OUTER_R;
const CY = PAD + OUTER_R;

const VIEW_W = RIGHT_CX + OUTER_R + PAD;
const FULL_H = CY + OUTER_R + PAD;
const VIEW_H = 240;

const CARDINAL_SLOTS = [
  { x: LEFT_CX, y: CY - CARDINAL_SLOT_R },
  { x: LEFT_CX - CARDINAL_SLOT_R, y: CY },
  { x: LEFT_CX, y: CY + CARDINAL_SLOT_R },
  { x: LEFT_CX + CARDINAL_SLOT_R, y: CY },
] as const;

const CORNER_SLOTS = [
  { x: RIGHT_CX - CORNER_OFFSET, y: CY - CORNER_OFFSET },
  { x: RIGHT_CX - CORNER_OFFSET, y: CY + CORNER_OFFSET },
  { x: RIGHT_CX + CORNER_OFFSET, y: CY + CORNER_OFFSET },
  { x: RIGHT_CX + CORNER_OFFSET, y: CY - CORNER_OFFSET },
] as const;

const positionConditions: PositionCondition[] = [
  {
    startsInWest: true,
    spreadsToNorth: true,
  },
  {
    startsInWest: true,
    spreadsToNorth: false,
  },
  {
    startsInWest: false,
    spreadsToNorth: false,
  },
  {
    startsInWest: false,
    spreadsToNorth: true,
  },
] as const;

const TowerPositionHint = ({ playerRole, strategy, className }: PositionHintProps) => {
  const roleOrder = getSameGroupRoles(playerRole, { positionConditions, strategy });
  return (
    <div className={clsx(styles.wrapper, styles.wide, className)}>
      <label className={styles.svgLabel}>踩塔</label>
      <svg
        className={styles.svg}
        viewBox={`0 ${FULL_H / 2 - VIEW_H / 2} ${VIEW_W} ${VIEW_H}`}
        xmlns="http://www.w3.org/2000/svg"
        role="img"
      >
        <title>Tower positions</title>
        <circle
          cx={LEFT_CX}
          cy={CY}
          r={OUTER_R}
          fill="none"
          stroke={STROKE}
          strokeWidth={STROKE_WIDTH}
        />
        {CARDINAL_SLOTS.map((slot, i) => (
          <RoleCircle
            key={`cardinal-${roleOrder[i]}`}
            x={slot.x}
            y={slot.y}
            label={roleOrder[i]}
            highlight={roleOrder[i] === playerRole}
          />
        ))}
        <circle
          cx={RIGHT_CX}
          cy={CY}
          r={OUTER_R}
          fill="none"
          stroke={STROKE}
          strokeWidth={STROKE_WIDTH}
        />
        {CORNER_SLOTS.map((slot, i) => (
          <RoleCircle
            key={`corner-${roleOrder[i]}`}
            x={slot.x}
            y={slot.y}
            label={roleOrder[i]}
            highlight={roleOrder[i] === playerRole}
          />
        ))}
      </svg>
    </div>
  );
};

export default TowerPositionHint;
