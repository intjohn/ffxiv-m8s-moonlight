import { lazy, Suspense, useRef, useEffect } from 'react';
import type { Game as GameCore } from './gameCore';
import { prefetchGameChunks } from './gameChunks';
import { useGameStore } from './store/gameStore';
import GameStatus from './ui/components/hud/GameStatus';
import PartyList from './ui/components/hud/PartyList';
import StartMenu from './ui/components/menu/StartMenu';
import { ALL_ROLES } from '@/party/partyRole';
import Countdown from './ui/components/countdown/Countdown';
import Scoreboard from './ui/components/hud/Scoreboard';
import CreditsFooter from './ui/components/footer/CreditsFooter';
import styles from './Game.module.css';
import BossHead from './ui/BossHead';
import clsx from 'clsx';
import FpsMeter from './ui/components/hud/FpsMeter';
import PlayerStates from './ui/components/hud/PlayerStates';

const ActionBar = lazy(() => import('./ui/components/actionBar/ActionBar'));

const MIN_LOADING_MS = 1500;

const Game = () => {
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const gameState = useGameStore(state => state.gameState);
  const playerDown = useGameStore(state => state.playerDown);
  const playerRole = useGameStore(state => state.playerRole);

  const gameCoreRef = useRef<GameCore | null>(null);

  const showGameContainer = ['loading', 'playing', 'paused', 'gameover'].includes(gameState);
  const showMenu = gameState === 'menu';
  const showBlur = ['menu', 'loading'].includes(gameState);
  const showLoading = gameState === 'loading';
  const showGameStatus = gameState === 'playing';
  const showActionBar = ['playing', 'gameover'].includes(gameState);
  const showScoreboard = ['gameover'].includes(gameState);
  const showCountdown = ['playing'].includes(gameState);
  const showCreditsFooter = ['menu', 'gameover', 'paused'].includes(gameState);
  const showFpsMeter = ['playing'].includes(gameState);
  const showPlayerStates = ['playing', 'paused'].includes(gameState);

  const actionBarDisabled = playerDown || gameState !== 'playing';

  useEffect(() => {
    if (!showGameContainer) return;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    prefetchGameChunks();
    void import('./audio/audioManager').then(({ preloadAudio }) => {
      void preloadAudio();
    });

    const loadingStartedAt = performance.now();

    void import('./gameCore').then(({ Game }) => {
      if (cancelled) return;
      const remaining = Math.max(0, MIN_LOADING_MS - (performance.now() - loadingStartedAt));
      timeoutId = setTimeout(() => {
        if (cancelled) return;
        gameCoreRef.current = new Game();
      }, remaining);
    });

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      gameCoreRef.current?.destroy();
      gameCoreRef.current = null;
    };
  }, [showGameContainer]);

  return (
    <div className={styles.main}>
      {showGameContainer && (
        <div id="gameContainer" className={styles.gameContainer} ref={gameContainerRef}></div>
      )}

      {showMenu && <StartMenu />}
      {
        <div className={clsx(styles.menuBlur, !showBlur && styles.fadeOut)}>
          {showLoading && (
            <div className={styles.loadingLabel}>
              <BossHead className={styles.bossHead} />
              Loading....
            </div>
          )}
        </div>
      }

      {showGameStatus && <GameStatus />}
      {showGameStatus && (
        <PartyList partyRoles={ALL_ROLES} playerRole={playerRole} fullHp={10000} />
      )}

      {showFpsMeter && <FpsMeter />}
      {showPlayerStates && <PlayerStates />}

      {showCountdown && <Countdown />}

      {showActionBar && (
        <Suspense fallback={null}>
          <ActionBar disabled={actionBarDisabled} />
        </Suspense>
      )}

      {showScoreboard && <Scoreboard />}

      {showCreditsFooter && <CreditsFooter />}
    </div>
  );
};

export default Game;
