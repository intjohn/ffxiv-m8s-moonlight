import clsx from 'clsx';

import RoleCircle, { STROKE, STROKE_WIDTH } from './RoleCircle';
import styles from './hint.module.css';
import { type PositionHintProps } from './types';
import { getSameGroupRoles, type PositionCondition } from './getSameGroupRoles';

const OUTER_R = 160;
const CX = 240;
const CY = 240;
const BAR_ANGLE = (25 * Math.PI) / 180;
const BAR_HALF_W = 36;
const BAR_HALF_L = 200;
const INNER_ALONG = 55;
const INNER_PERP = 75;
const ARROW_R = OUTER_R + 48;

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

const SLOTS = [
  {
    x: CX + BAR_DIR.x * INNER_ALONG - BAR_PERP.x * INNER_PERP,
    y: CY + BAR_DIR.y * INNER_ALONG - BAR_PERP.y * INNER_PERP,
  },
  { x: CX, y: CY + OUTER_R },
  {
    x: CX - BAR_DIR.x * INNER_ALONG + BAR_PERP.x * INNER_PERP,
    y: CY - BAR_DIR.y * INNER_ALONG + BAR_PERP.y * INNER_PERP,
  },
  { x: CX, y: CY - OUTER_R },
] as const;

function polar(angleRad: number, radius: number): { x: number; y: number } {
  return {
    x: CX + radius * Math.cos(angleRad),
    y: CY - radius * Math.sin(angleRad),
  };
}

const ARROW_START = polar((-42 * Math.PI) / 180, ARROW_R);
const ARROW_END = polar((12 * Math.PI) / 180, ARROW_R);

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
  return (
    <div className={clsx(styles.wrapper, className)}>
      <svg
        className={styles.svg}
        viewBox="20 20 480 440"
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
            markerWidth="12"
            markerHeight="12"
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
