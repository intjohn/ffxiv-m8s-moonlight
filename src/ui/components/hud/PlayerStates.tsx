import { useGameStore } from '@/store/gameStore';
import styles from './PlayerStates.module.css';
import { BUFF_STATE_METADATA, BuffStateName } from '@/skills/buffState';

type PlayerStateIconProps = {
  name: BuffStateName;
  remainSec: number;
  svgFilename: string;
};

const PlayerStateIcon = ({ name, remainSec, svgFilename }: PlayerStateIconProps) => {
  return (
    <div className={styles.playerState}>
      <img src={svgFilename} alt={name} />
      <label>{remainSec}</label>
    </div>
  );
};

const PlayerStates = () => {
  const playerStates = useGameStore(state => state.playerStates);

  return (
    <div className={styles.playerStatesBar}>
      {playerStates.map(state => (
        <PlayerStateIcon
          key={state.name}
          name={state.name}
          remainSec={state.remainSec}
          svgFilename={BUFF_STATE_METADATA[state.name].svgFilename}
        />
      ))}
    </div>
  );
};

export default PlayerStates;
