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

const Game = () => {
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const gameState = useGameStore(state => state.gameState);
  const playerDown = useGameStore(state => state.playerDown);
  const playerRole = useGameStore(state => state.playerRole);

  const gameCoreRef = useRef<GameCore | null>(null);

  const showGameContainer = ['playing', 'paused', 'gameover'].includes(gameState);
  const showMenu = gameState === 'menu';
  const showGameStatus = gameState === 'playing';
  const showActionBar = ['playing', 'gameover'].includes(gameState);
  const showScoreboard = ['gameover'].includes(gameState);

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
    <div id="main">
      {showGameContainer && <div id="gameContainer" ref={gameContainerRef}></div>}

      {showMenu && (
        <>
          <StartMenu />
          <div id="menuBlur"></div>
        </>
      )}

      {showGameStatus && <GameStatus />}
      {showGameStatus && <PartyList partyRoles={ALL_ROLES} playerRole={playerRole} fullHp={10000} />}

      <Countdown />

      {showActionBar && <ActionBar disabled={playerDown} />}

      {showScoreboard && <Scoreboard />}

      <footer id="creditsFooter" className="credits-footer" aria-expanded="false">
        <div className="credits-bar">
          <div className="credits-edge-line credits-edge-line--left" aria-hidden="true"></div>
          <button type="button" id="creditsToggle" className="credits-toggle">Credits</button>
          <div className="credits-edge-line credits-edge-line--right" aria-hidden="true"></div>
        </div>
        <div id="creditsPanel" className="credits-panel">
          <p>Background Music by <a href="https://amachamusic.chagasi.com/" target="_blank" rel="noopener noreferrer">Amacha Music Factory</a></p>
          <p>Sound Effects by <a href="https://soundeffect-lab.info/" target="_blank" rel="noopener noreferrer">Sound Effect Lab</a></p>
        </div>
      </footer>
    </div>
  );
};

export default Game;
