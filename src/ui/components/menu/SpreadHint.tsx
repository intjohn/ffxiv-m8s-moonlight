import clsx from 'clsx';
import { PartyRoleName } from '@/party/partyRole';

import styles from './SpreadHint.module.css';
import { SpreadStrategy } from '@/mechanisms/beckonMoonlight/npcStrategy';

export interface SpreadHintProps {
  spreadStrategy: SpreadStrategy;
  playerRole?: PartyRoleName;
  className?: string;
}

const COS_45 = Math.cos(Math.PI / 4);

const CX = 200;
const CY = 0;
const OUTER_R = 200;
const SMALL_R = 28;
const SLOT_R = OUTER_R - SMALL_R - 4;

const MMW_CY = -50;
const MMW_OUTER_R = 250;

/** Clock-ish angles (deg, math CCW from +x) for ~8, ~7, ~5, ~4 with a wider gap at 6. */
const SLOT_ANGLES_DEG = [210, 250, 290, 330] as const;

const MMW_SLOTS = [
  {
    x: CX - MMW_OUTER_R * Math.cos(Math.PI / 4) + SMALL_R,
    y: MMW_CY + MMW_OUTER_R * Math.sin(Math.PI / 4),
  },
  {
    x: CX - (MMW_OUTER_R * COS_45) / 2 + SMALL_R / 2,
    y: MMW_CY + (MMW_OUTER_R * COS_45) / 2 + SMALL_R / 2,
  },
  {
    x: CX + (MMW_OUTER_R * COS_45) / 2 - SMALL_R / 2,
    y: MMW_CY + (MMW_OUTER_R * COS_45) / 2 + SMALL_R / 2,
  },
  {
    x: CX + MMW_OUTER_R * Math.cos(Math.PI / 4) - SMALL_R,
    y: MMW_CY + MMW_OUTER_R * Math.sin(Math.PI / 4),
  },
];

/** Left-to-right along the bottom arc. */
const GAME8_TH_GROUP = ['MT', 'H1', 'ST', 'H2'] as const satisfies [
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
];
const GAME8_DPS_GROUP = ['D3', 'D1', 'D2', 'D4'] as const satisfies [
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
];

/** Left-to-right along the quarter edge */
const MMW_TH_GROUP = ['H1', 'MT', 'ST', 'H2'] as const satisfies [
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
];
const MMW_DPS_GROUP = ['D3', 'D1', 'D2', 'D4'] as const satisfies [
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
  PartyRoleName,
];

function slotCenter(angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + SLOT_R * Math.cos(rad),
    y: CY - SLOT_R * Math.sin(rad),
  };
}

const getCircle = (x: number, y: number, label: PartyRoleName, highlight: boolean) => {
  return (
    <g key={label} className={highlight ? styles.active : ''}>
      <circle cx={x} cy={y} r={SMALL_R} fill="none" stroke="#fff" strokeWidth={1.5} />
      <text className={styles.label} x={x} y={y} textAnchor="middle" dominantBaseline="central">
        {label}
      </text>
      {highlight && (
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
};

const getGame8SpreadGraph = (playerRole?: PartyRoleName) => {
  const labels = playerRole?.startsWith('D') ? GAME8_DPS_GROUP : GAME8_TH_GROUP;
  return (
    <>
      <circle cx={CX} cy={0} r={OUTER_R} fill="none" stroke="#fff" strokeWidth={1.5} />
      {SLOT_ANGLES_DEG.map((angle, i) => {
        const { x, y } = slotCenter(angle);
        return getCircle(x, y, labels[i], playerRole === labels[i]);
      })}
    </>
  );
};

const getArcCut = (leftCorner: boolean) => {
  const r = MMW_OUTER_R;
  const sr = SMALL_R;
  const sx = CX - r * COS_45 + sr;
  const sy = MMW_CY + r * COS_45;
  const rsx = CX + r * COS_45 - sr;
  const srAngle = Math.atan2(sx - r, sy);
  const cornerAngle = Math.PI / 2 + srAngle * 2;
  return {
    x: leftCorner ? sx + Math.sin(cornerAngle) * sr : rsx - Math.sin(cornerAngle) * sr,
    y: sy + Math.cos(cornerAngle) * sr,
  };
};

const getMmwSpreadGraph = (playerRole?: PartyRoleName) => {
  const labels = playerRole?.startsWith('D') ? MMW_DPS_GROUP : MMW_TH_GROUP;
  const cx = CX;
  const cy = MMW_CY;
  const r = MMW_OUTER_R;
  const sr = SMALL_R;
  const leftEdgeCut1 = [cx - (r * COS_45) / 2 + sr / 2, cy + (r * COS_45) / 2 - sr / 2];
  const leftEdgeCut2 = [cx - (r * COS_45) / 2 - sr / 2, cy + (r * COS_45) / 2 + sr / 2];
  const leftEdgeCut3 = [cx - r * COS_45 + sr, cy + r * COS_45 - sr];
  const rightEdgeCut1 = [cx + (r * COS_45) / 2 - sr / 2, cy + (r * COS_45) / 2 - sr / 2];
  const rightEdgeCut2 = [cx + (r * COS_45) / 2 + sr / 2, cy + (r * COS_45) / 2 + sr / 2];
  const rightEdgeCut3 = [cx + r * COS_45 - sr, cy + r * COS_45 - sr];
  const leftArcCut = getArcCut(true);
  const rightArcCut = getArcCut(false);
  // const leftCorner = [cx - r * COS_45, cy + r * COS_45];
  // const rightCorner = [cx + r * COS_45, cy + r * COS_45];
  const arcPathData = `M ${cx} ${cy}
                       L ${leftEdgeCut1[0]} ${leftEdgeCut1[1]}
                       M ${leftEdgeCut2[0]} ${leftEdgeCut2[1]}
                       L ${leftEdgeCut3[0]} ${leftEdgeCut3[1]}
                       M ${leftArcCut.x} ${leftArcCut.y}
                       A ${r} ${r} 0 0 0 ${rightArcCut.x} ${rightArcCut.y}
                       M ${rightEdgeCut3[0]} ${rightEdgeCut3[1]}
                       L ${rightEdgeCut2[0]} ${rightEdgeCut2[1]}
                       M ${rightEdgeCut1[0]} ${rightEdgeCut1[1]}
                       L ${cx} ${cy}`;
  return (
    <>
      <path d={arcPathData} fill="none" stroke="#fff" strokeWidth={1.5} />
      {MMW_SLOTS.map((slot, i) => getCircle(slot.x, slot.y, labels[i], playerRole === labels[i]))}
    </>
  );
};

const SpreadHint = ({ spreadStrategy, playerRole, className }: SpreadHintProps) => {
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
        {spreadStrategy === 'Game8'
          ? getGame8SpreadGraph(playerRole)
          : getMmwSpreadGraph(playerRole)}
      </svg>
    </div>
  );
};

export default SpreadHint;
