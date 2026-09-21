import clsx from 'clsx';

import RoleCircle, { SMALL_R, STROKE, STROKE_WIDTH } from './RoleCircle';
import styles from './hint.module.css';
import { type PositionHintProps } from './types';
import { getSameGroupRoles, PositionCondition } from './getSameGroupRoles';

const OUTER_R = 180;
const LANE_HALF = 45;
const LANE_EXTEND = 40;
const PAD = 50;
const SLOT_DX = 85;
const SLOT_DY = 90;
const ARROW_START_FROM_CENTER = 40;
const ARROW_END_FROM_ROLE_CIRCLE = 8;

const CX = PAD + OUTER_R;
const CY = PAD + OUTER_R;
const VIEW_W = CX + OUTER_R + PAD;
const FULL_H = CY + OUTER_R + PAD;
const VIEW_H = 240;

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

function radialArrow(slot: { x: number; y: number }) {
  const dx = slot.x - CX;
  const dy = slot.y - CY;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  return {
    x1: CX + ux * ARROW_START_FROM_CENTER,
    y1: CY + uy * ARROW_START_FROM_CENTER,
    x2: slot.x - ux * (SMALL_R + ARROW_END_FROM_ROLE_CIRCLE),
    y2: slot.y - uy * (SMALL_R + ARROW_END_FROM_ROLE_CIRCLE),
  };
}

const ARROWS = SLOTS.map(radialArrow);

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
      <label className={clsx(styles.svgLabel, styles.center)}>擊退</label>
      <svg
        className={styles.svg}
        viewBox={`0 ${FULL_H / 2 - VIEW_H / 2} ${VIEW_W} ${VIEW_H}`}
        xmlns="http://www.w3.org/2000/svg"
        role="img"
      >
        <title>Knockback spread positions</title>
        <defs>
          <marker
            id="knockback-spread-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="8"
            markerHeight="8"
            orient="auto"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill={STROKE} />
          </marker>
        </defs>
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
        {ARROWS.map((arrow, i) => (
          <line
            key={`arrow-${i}`}
            x1={arrow.x1}
            y1={arrow.y1}
            x2={arrow.x2}
            y2={arrow.y2}
            stroke={STROKE}
            strokeWidth={2.5}
            markerEnd="url(#knockback-spread-arrow)"
          />
        ))}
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
