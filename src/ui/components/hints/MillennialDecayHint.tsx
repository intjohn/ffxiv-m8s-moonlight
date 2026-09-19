import KnockbackSpreadHint from './KnockbackSpreadHint';
import RoundingPositionHint from './RoundingPositionHint';
import TowerPositionHint from './TowerPositionHint';
import Slideshow from '../slideshow/Slideshow';
import { type PositionHintProps } from './types';

const MillennialDecayHint = ({ playerRole, strategy, className }: PositionHintProps) => {
  return (
    <Slideshow className={className}>
      <KnockbackSpreadHint playerRole={playerRole} strategy={strategy} />
      <RoundingPositionHint playerRole={playerRole} strategy={strategy} />
      <TowerPositionHint playerRole={playerRole} strategy={strategy} />
    </Slideshow>
  );
};

export default MillennialDecayHint;
