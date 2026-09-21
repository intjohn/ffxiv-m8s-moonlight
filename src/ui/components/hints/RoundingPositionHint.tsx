import clsx from 'clsx';

import RoleCircle, { STROKE, STROKE_WIDTH, SMALL_R } from './RoleCircle';
import styles from './hint.module.css';
import { type PositionHintProps } from './types';
import { getSameGroupRoles, type PositionCondition } from './getSameGroupRoles';
import { getRoleStrategy } from '@/mechanisms/millennialDecay/strategies';

const OUTER_R = 180;
const CX = 240;
const CY = 240;
const BAR_ANGLE = (15 * Math.PI) / 180;
const BAR_HALF_W = 36;
const BAR_HALF_L = 220;
const INNER_ALONG = 85;
const INNER_PERP = 75;
const ARROW_R = OUTER_R + 48;
const ARROW_TAIL_EXTEND = 155;
const ARROW_HEAD_EXTEND = 8;

const COS = Math.cos(BAR_ANGLE);
const SIN = Math.sin(BAR_ANGLE);

const BAR_DIR = { x: COS, y: -SIN };
const BAR_PERP = { x: -SIN, y: -COS };

function barCorner(along: number, perp: number): { x: number; y: number } {
  return {
    x: CX + BAR_DIR.x * along + BAR_PERP.x * perp,
    y: CY + BAR_DIR.y * along + BAR_PERP.y * perp,
  };
}

const BAR_CORNERS = [
  barCorner(-BAR_HALF_L, -BAR_HALF_W),
  barCorner(BAR_HALF_L, -BAR_HALF_W),
  barCorner(BAR_HALF_L, BAR_HALF_W),
  barCorner(-BAR_HALF_L, BAR_HALF_W),
];

const BAR_PATH = `M ${BAR_CORNERS.map(c => `${c.x} ${c.y}`).join(' L ')} Z`;

const SOUTH_CIRCLE_PAD = 7;

const SLOTS = [
  {
    x: CX + BAR_DIR.x * INNER_ALONG - BAR_PERP.x * INNER_PERP,
    y: CY + BAR_DIR.y * INNER_ALONG - BAR_PERP.y * INNER_PERP,
  },
  { x: CX, y: CY + OUTER_R - SMALL_R - SOUTH_CIRCLE_PAD },
  {
    x: CX - BAR_DIR.x * INNER_ALONG + BAR_PERP.x * INNER_PERP,
    y: CY - BAR_DIR.y * INNER_ALONG + BAR_PERP.y * INNER_PERP,
  },
  { x: CX, y: CY - OUTER_R + SMALL_R + SOUTH_CIRCLE_PAD },
] as const;

function polar(angleRad: number, radius: number): { x: number; y: number } {
  return {
    x: CX + radius * Math.cos(angleRad),
    y: CY - radius * Math.sin(angleRad),
  };
}

const ARROW_START = polar((-52 * Math.PI) / 180, ARROW_R);
const ARROW_END = polar((-2 * Math.PI) / 180, ARROW_R);

const UPPER_ARROW_START = polar((-52 * Math.PI) / 180 + Math.PI, ARROW_R);
const UPPER_ARROW_END = polar((-2 * Math.PI) / 180 + Math.PI, ARROW_R);

function barParallelArrow(slot: { x: number; y: number }, dirSign: 1 | -1) {
  const dx = BAR_DIR.x * dirSign;
  const dy = BAR_DIR.y * dirSign;
  const tail = SMALL_R + ARROW_TAIL_EXTEND;
  const head = SMALL_R + ARROW_HEAD_EXTEND;
  return {
    x1: slot.x - dx * tail,
    y1: slot.y - dy * tail,
    x2: slot.x - dx * head,
    y2: slot.y - dy * head,
  };
}

const BAR_ARROWS = [barParallelArrow(SLOTS[0], 1), barParallelArrow(SLOTS[2], -1)] as const;

const positionConditions: PositionCondition[] = [
  {
    startsInWest: true,
    leadsTheWay: true,
  },
  {
    startsInWest: true,
    leadsTheWay: false,
  },
  {
    startsInWest: false,
    leadsTheWay: true,
  },
  {
    startsInWest: false,
    leadsTheWay: false,
  },
] as const;

const RoundingPositionHint = ({ playerRole, strategy, className }: PositionHintProps) => {
  const roleOrder = getSameGroupRoles(playerRole, { positionConditions, strategy });
  const showBottomHalf = getRoleStrategy(playerRole, strategy).startsInWest;
  const viewBoxY = showBottomHalf ? 240 : 0;
  return (
    <div className={clsx(styles.wrapper, className)}>
      <label className={clsx(styles.svgLabel, showBottomHalf ? styles.bottom : styles.top)}>
        迴避直線攻擊
      </label>
      <svg
        className={styles.svg}
        viewBox={`0 ${viewBoxY} 500 240`}
        xmlns="http://www.w3.org/2000/svg"
        role="img"
      >
        <title>Rounding positions</title>
        <defs>
          <marker
            id="rounding-arrow"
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
        <circle
          cx={CX}
          cy={CY}
          r={OUTER_R}
          fill="none"
          stroke={STROKE}
          strokeWidth={STROKE_WIDTH}
        />
        <path
          d={BAR_PATH}
          fill="none"
          stroke={STROKE}
          strokeWidth={STROKE_WIDTH}
          strokeDasharray="10 8"
        />
        <path
          d={`M ${ARROW_START.x} ${ARROW_START.y} A ${ARROW_R} ${ARROW_R} 0 0 0 ${ARROW_END.x} ${ARROW_END.y}`}
          fill="none"
          stroke={STROKE}
          strokeWidth={2.5}
          markerEnd="url(#rounding-arrow)"
        />
        <path
          d={`M ${UPPER_ARROW_START.x} ${UPPER_ARROW_START.y} A ${ARROW_R} ${ARROW_R} 0 0 0 ${UPPER_ARROW_END.x} ${UPPER_ARROW_END.y}`}
          fill="none"
          stroke={STROKE}
          strokeWidth={2.5}
          markerEnd="url(#rounding-arrow)"
        />
        {BAR_ARROWS.map((arrow, i) => (
          <line
            key={`bar-arrow-${i}`}
            x1={arrow.x1}
            y1={arrow.y1}
            x2={arrow.x2}
            y2={arrow.y2}
            stroke={STROKE}
            strokeWidth={2.5}
            markerEnd="url(#rounding-arrow)"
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

export default RoundingPositionHint;
