import clsx from 'clsx';
import { PartyRoleName } from '@/party/partyRole';

import styles from './SpreadHint.module.css';

export interface SpreadHintProps {
  /** Left-to-right along the bottom arc. */
  labels?: [PartyRoleName, PartyRoleName, PartyRoleName, PartyRoleName];
  playerRole?: PartyRoleName;
  className?: string;
}

const DEFAULT_LABELS = ['MT', 'H1', 'ST', 'H2'] as const satisfies [PartyRoleName, PartyRoleName, PartyRoleName, PartyRoleName];

/** Clock-ish angles (deg, math CCW from +x) for ~8, ~7, ~5, ~4 with a wider gap at 6. */
const SLOT_ANGLES_DEG = [210, 250, 290, 330] as const;

const CX = 200;
const CY = 0;
const OUTER_R = 200;
const SMALL_R = 28;
const SLOT_R = OUTER_R - SMALL_R - 4;

function slotCenter(angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + SLOT_R * Math.cos(rad),
    y: CY - SLOT_R * Math.sin(rad),
  };
}

const SpreadHint = ({ labels = DEFAULT_LABELS, playerRole, className }: SpreadHintProps) => {
  return (
    <div className={clsx(styles.wrapper, className)}>
      <svg
        className={styles.svg}
        viewBox="-15 0 430 240"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden={false}
        role="img"
      >
        <title>Spread positions</title>
        <circle
          cx={CX}
          cy={CY}
          r={OUTER_R}
          fill="none"
          stroke="#fff"
          strokeWidth={1.5}
        />
        {SLOT_ANGLES_DEG.map((angle, i) => {
          const { x, y } = slotCenter(angle);
          return (
            <g key={angle} className={playerRole === labels[i] ? styles.active : ''}>
              <circle
                cx={x}
                cy={y}
                r={SMALL_R}
                fill="none"
                stroke="#fff"
                strokeWidth={1.5}
              />
              <text
                className={styles.label}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {labels[i]}
              </text>
              {playerRole === labels[i] && (
                <circle
                  cx={x}
                  cy={y}
                  r={SMALL_R}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={1.5}
                  className={styles.pulseRing}
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default SpreadHint;
