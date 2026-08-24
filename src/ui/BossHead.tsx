const HEAD_CX = 60;
const HEAD_CY = 64;
const HEAD_R = 36;
const SPIKE_LENGTH = 20;
const SPIKE_HALF_ANGLE = 15;
/** 9 o'clock, 10:30, 12 o'clock, 1:30, 3 o'clock */
const SPIKE_ANGLES_DEG = [180, -135, -90, -45, 0];

const toRad = (deg: number) => (deg * Math.PI) / 180;

const spikePoints = (angleDeg: number) => {
  const tipAngle = toRad(angleDeg);
  const left = toRad(angleDeg + SPIKE_HALF_ANGLE);
  const right = toRad(angleDeg - SPIKE_HALF_ANGLE);
  const baseR = HEAD_R - 1;
  const tipR = HEAD_R + SPIKE_LENGTH;
  return [
    [HEAD_CX + baseR * Math.cos(left), HEAD_CY + baseR * Math.sin(left)],
    [HEAD_CX + tipR * Math.cos(tipAngle), HEAD_CY + tipR * Math.sin(tipAngle)],
    [HEAD_CX + baseR * Math.cos(right), HEAD_CY + baseR * Math.sin(right)],
  ]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
};

export type BossHeadProps = {
  className?: string;
};

const BossHead = ({ className }: BossHeadProps) => {
  return (
    <svg
      viewBox="0 0 120 112"
      className={className}
      role="img"
      aria-label="Boss head"
    >
      {SPIKE_ANGLES_DEG.map((angle) => (
        <polygon key={angle} points={spikePoints(angle)} fill="#e6c445" />
      ))}
      <circle cx={HEAD_CX} cy={HEAD_CY} r={HEAD_R} fill="#c4c4c4" />
      <rect x="38" y="47" width="18" height="5" fill="#111" transform="rotate(24 47 49.5)" />
      <rect x="64" y="47" width="18" height="5" fill="#111" transform="rotate(-24 73 49.5)" />
      <rect x="40" y="56" width="14" height="9" fill="#111" />
      <rect x="66" y="56" width="14" height="9" fill="#111" />
      <circle cx="47" cy="60.5" r="3.2" fill="#e31c23" />
      <circle cx="73" cy="60.5" r="3.2" fill="#e31c23" />
    </svg>
  );
};

export default BossHead;
