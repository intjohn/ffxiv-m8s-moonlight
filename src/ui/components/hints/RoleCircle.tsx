import { type PartyRoleName } from '@/party/partyRole';

import styles from './hint.module.css';

export const SMALL_R = 28;
export const STROKE = '#fff';
export const STROKE_WIDTH = 1.5;

type RoleCircleProps = {
  x: number;
  y: number;
  label: PartyRoleName;
  highlight: boolean;
};

const RoleCircle = ({ x, y, label, highlight }: RoleCircleProps) => {
  return (
    <g className={highlight ? styles.active : undefined}>
      <circle cx={x} cy={y} r={SMALL_R} fill="none" stroke={STROKE} strokeWidth={STROKE_WIDTH} />
      <text className={styles.label} x={x} y={y} textAnchor="middle" dominantBaseline="central">
        {label}
      </text>
      {highlight && (
        <circle
          cx={x}
          cy={y}
          r={SMALL_R}
          fill="none"
          stroke={STROKE}
          strokeWidth={STROKE_WIDTH}
          className={styles.pulseRing}
        />
      )}
    </g>
  );
};

export default RoleCircle;
