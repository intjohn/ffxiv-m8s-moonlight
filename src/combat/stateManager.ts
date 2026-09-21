import { useGameStore } from '@/store/gameStore';
import { BUFF_STATE_METADATA, type BuffStateName } from '@/skills/buffState';
import { gameEventSystem } from '@/events/gameEventSystem';
import type { GameContext } from '@/gameContext';

type StateInfo = {
  name: BuffStateName;
  remainSec: number;
  remainSecDisplay: number;
};

export class StateManager {
  private playerStates: StateInfo[] = [];

  private cleanUpAddPlayerStateListener = () => {};

  constructor(private gameContext: GameContext) {
    this.cleanUpAddPlayerStateListener = gameEventSystem.on(
      'gainBuffState',
      (buffStates: BuffStateName[]) => {
        for (const buffState of buffStates) {
          this.addPlayerState(buffState);
        }
        this.updateGameStore();
      },
    );
  }

  destroy() {
    this.cleanUpAddPlayerStateListener();
  }

  update(dt: number) {
    let displayChanged = false;
    this.playerStates = this.playerStates.reduce((acc, stateInfo) => {
      const newRemainSec = stateInfo.remainSec - dt;
      if (newRemainSec <= 0) {
        displayChanged = true;
        this.removeStateEffect(stateInfo.name);
        return acc;
      }
      const newRemainSecDisplay = Math.round(newRemainSec);
      if (newRemainSecDisplay !== stateInfo.remainSecDisplay) {
        displayChanged = true;
      }
      return [
        ...acc,
        { ...stateInfo, remainSec: newRemainSec, remainSecDisplay: newRemainSecDisplay },
      ];
    }, [] as StateInfo[]);
    if (displayChanged) {
      this.updateGameStore();
    }
  }

  private addPlayerState(newPlayerState: BuffStateName) {
    let foundOldState = false;
    const state = BUFF_STATE_METADATA[newPlayerState];
    if (!state) return;

    const newPlayerStates = this.playerStates.map(playerState => {
      if (playerState.name === newPlayerState) {
        foundOldState = true;
        return {
          ...playerState,
          remainSec: state.durationSec,
          remainSecDisplay: Math.round(state.durationSec),
        };
      }
      return playerState;
    });
    if (!foundOldState) {
      newPlayerStates.push({
        name: newPlayerState,
        remainSec: state.durationSec,
        remainSecDisplay: Math.round(state.durationSec),
      });
      this.handleStateEffect(newPlayerState);
    }
    this.playerStates = newPlayerStates;
  }

  private handleStateEffect(stateName: BuffStateName) {
    const state = BUFF_STATE_METADATA[stateName];
    if (!state) return;
    if (state.type === 'moveSpeed') {
      this.gameContext.player?.setMoveSpeedFactor(
        this.gameContext.player?.getMoveSpeedFactor() * state.value,
      );
      const playerGroup = this.gameContext.player?.getGroup();
      if (playerGroup) {
        this.gameContext.floatingCombatTextManager?.playFloatingCombatText(
          playerGroup,
          state.label,
          'gainState',
        );
      }
    } else if (state.type === 'refuseMove') {
      this.gameContext.player?.setKnockbackDisabled(true);
      const playerGroup = this.gameContext.player?.getGroup();
      if (playerGroup) {
        this.gameContext.floatingCombatTextManager?.playFloatingCombatText(
          playerGroup,
          state.label,
          'gainState',
        );
      }
    }
  }

  private removeStateEffect(stateName: BuffStateName) {
    const state = BUFF_STATE_METADATA[stateName];
    if (!state) return;
    if (state.type === 'moveSpeed') {
      this.gameContext.player?.setMoveSpeedFactor(
        this.gameContext.player?.getMoveSpeedFactor() / state.value,
      );
      const playerGroup = this.gameContext.player?.getGroup();
      if (playerGroup) {
        this.gameContext.floatingCombatTextManager?.playFloatingCombatText(
          playerGroup,
          state.label,
          'removeState',
        );
      }
    } else if (state.type === 'refuseMove') {
      this.gameContext.player?.setKnockbackDisabled(false);
      const playerGroup = this.gameContext.player?.getGroup();
      if (playerGroup) {
        this.gameContext.floatingCombatTextManager?.playFloatingCombatText(
          playerGroup,
          state.label,
          'removeState',
        );
      }
    }
  }

  private updateGameStore() {
    useGameStore.getState().updatePlayerStates(
      this.playerStates.map(stateInfo => ({
        name: stateInfo.name,
        remainSec: stateInfo.remainSecDisplay,
      })),
    );
  }
}
