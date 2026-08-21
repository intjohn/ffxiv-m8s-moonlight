import { useRef, useEffect } from 'react';
import { Game as GameCore } from './gameCore';
import { useGameStore } from './store/gameStore';
import ActionBar from './ui/components/actionBar/ActionBar';
import GameStatus from './ui/components/hud/GameStatus';
import PartyList from './ui/components/hud/PartyList';
import StartMenu from './ui/components/menu/StartMenu';
import { ALL_ROLES } from '@/party/partyRole';
import Countdown from './ui/components/countdown/Countdown';
import Scoreboard from './ui/components/hud/Scoreboard';
import CreditsFooter from './ui/components/footer/CreditsFooter';
import styles from './Game.module.css';

const Game = () => {
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const gameState = useGameStore(state => state.gameState);
  const playerDown = useGameStore(state => state.playerDown);
  const playerRole = useGameStore(state => state.playerRole);

  const gameCoreRef = useRef<GameCore | null>(null);

  const showGameContainer = ['loading', 'playing', 'paused', 'gameover'].includes(gameState);
  const showMenu = gameState === 'menu';
  const showBlur = ['menu', 'loading'].includes(gameState);
  const showGameStatus = gameState === 'playing';
  const showActionBar = ['playing', 'gameover'].includes(gameState);
  const showScoreboard = ['gameover'].includes(gameState);
  const showCountdown = ['playing'].includes(gameState);
  const showCreditsFooter = ['menu', 'gameover', 'paused'].includes(gameState);

  const actionBarDisabled = playerDown || gameState !== 'playing';

  useEffect(() => {
    if (showGameContainer) {
      gameCoreRef.current = new GameCore();
      return () => {
        gameCoreRef.current?.destroy();
        gameCoreRef.current = null;
      };
    }
  }, [showGameContainer]);

  return (
    <div className={styles.main}>
      {showGameContainer && <div id="gameContainer" className={styles.gameContainer} ref={gameContainerRef}></div>}

      {showMenu && <StartMenu />}
      {showBlur && <div className={styles.menuBlur}></div>}

      {showGameStatus && <GameStatus />}
      {showGameStatus && <PartyList partyRoles={ALL_ROLES} playerRole={playerRole} fullHp={10000} />}

      {showCountdown && <Countdown />}

      {showActionBar && <ActionBar disabled={actionBarDisabled} />}

      {showScoreboard && <Scoreboard />}

      {showCreditsFooter && <CreditsFooter />}
    </div>
  );
};

export default Game;
