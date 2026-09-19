import clsx from 'clsx';

import RoleCircle, { STROKE, STROKE_WIDTH } from './RoleCircle';
import styles from './hint.module.css';
import { type PositionHintProps } from './types';
import { getSameGroupRoles, PositionCondition } from './getSameGroupRoles';

const OUTER_R = 180;
const LANE_HALF = 50;
const LANE_EXTEND = 40;
const PAD = 50;
const SLOT_DX = 100;
const SLOT_DY = 90;

const CX = PAD + OUTER_R;
const CY = PAD + OUTER_R;
const VIEW_W = CX + OUTER_R + PAD;
const VIEW_H = CY + OUTER_R + PAD;

const INTERSECT_DY = Math.sqrt(OUTER_R * OUTER_R - LANE_HALF * LANE_HALF);

const LEFT_X = CX - LANE_HALF;
const RIGHT_X = CX + LANE_HALF;
const TOP_Y = CY - INTERSECT_DY;
const BOTTOM_Y = CY + INTERSECT_DY;

const RECT_Y = CY - OUTER_R - LANE_EXTEND;
const RECT_H = (OUTER_R + LANE_EXTEND) * 2;

const SLOTS = [
  { x: CX - SLOT_DX, y: CY - SLOT_DY },
  { x: CX - SLOT_DX, y: CY + SLOT_DY },
  { x: CX + SLOT_DX, y: CY + SLOT_DY },
  { x: CX + SLOT_DX, y: CY - SLOT_DY },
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

const KnockbackSpreadHint = ({ playerRole, strategy, className }: PositionHintProps) => {
  const roleOrder = getSameGroupRoles(playerRole, { positionConditions, strategy });
  return (
    <div className={clsx(styles.wrapper, className)}>
      <svg
        className={styles.svg}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        xmlns="http://www.w3.org/2000/svg"
        role="img"
      >
        <title>Knockback spread positions</title>
        <path
          d={`M ${LEFT_X} ${TOP_Y} A ${OUTER_R} ${OUTER_R} 0 0 0 ${LEFT_X} ${BOTTOM_Y}`}
          fill="none"
          stroke={STROKE}
          strokeWidth={STROKE_WIDTH}
        />
        <path
          d={`M ${RIGHT_X} ${TOP_Y} A ${OUTER_R} ${OUTER_R} 0 0 1 ${RIGHT_X} ${BOTTOM_Y}`}
          fill="none"
          stroke={STROKE}
          strokeWidth={STROKE_WIDTH}
        />
        <rect
          x={LEFT_X}
          y={RECT_Y}
          width={LANE_HALF * 2}
          height={RECT_H}
          fill="none"
          stroke={STROKE}
          strokeWidth={STROKE_WIDTH}
          strokeDasharray="10 8"
        />
        {SLOTS.map((slot, i) => (
          <RoleCircle
            key={roleOrder[i]}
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

export default KnockbackSpreadHint;
