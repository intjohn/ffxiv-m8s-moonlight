import { playSfx } from '@/audio/audioManager';
import { type AllAction, ACTION_METADATA } from '@/skills/actions';
import { gameEventSystem } from '@/events/gameEventSystem';
import type { Movement } from '@/controls/inputManager';
import { useScoreStore } from '@/store/scoreStore';
import { useSkillStore } from '@/store/skillStore';
import { removeFromArray } from '@/utils/utils';
import { useGameStore } from '@/store/gameStore';
import { type BuffStateName } from './buffState';

type ActionCdState = {
  remainingCd: number;
  prevRemainingCd: number;
  renderDone: boolean;
  fullCycle: number;
};

type CdRadarHandler = (percentage: number) => void;

const GCD_SEC = 2.5;
const ABILITY_CD_SEC = 0.5;
const SYSTEM_LOCK_SEC = 0.5;
const BUFFER_SEC = 0.5;

let skillSystem: SkillSystem | null = null;

export class SkillSystem {
  private enabled = false;
  private advancedMode = false;
  private remainingSystemLock = 0;
  private queuedAction: AllAction | null = null;
  private cleanUpButtonMountListener = () => {};
  private cleanUpActionPressedListener = () => {};
  private actionCdStates = {
    skill1: { remainingCd: 0, prevRemainingCd: 0, fullCycle: GCD_SEC, renderDone: true as boolean },
    skill2: { remainingCd: 0, prevRemainingCd: 0, fullCycle: GCD_SEC, renderDone: true as boolean },
    skill3: { remainingCd: 0, prevRemainingCd: 0, fullCycle: GCD_SEC, renderDone: true as boolean },
    skill4: { remainingCd: 0, prevRemainingCd: 0, fullCycle: GCD_SEC, renderDone: true as boolean },
    ability1: {
      remainingCd: 0,
      prevRemainingCd: 0,
      fullCycle: ABILITY_CD_SEC,
      renderDone: true as boolean,
    },
    ability2: {
      remainingCd: 0,
      prevRemainingCd: 0,
      fullCycle: ABILITY_CD_SEC,
      renderDone: true as boolean,
    },
    sprint: {
      remainingCd: 0,
      prevRemainingCd: 0,
      fullCycle: ABILITY_CD_SEC,
      renderDone: true as boolean,
    },
    armLength: {
      remainingCd: 0,
      prevRemainingCd: 0,
      fullCycle: ABILITY_CD_SEC,
      renderDone: true as boolean,
    },
  } satisfies Record<AllAction, ActionCdState>;
  private cdRadarHandlers: Record<AllAction, CdRadarHandler[]> = {
    skill1: [],
    skill2: [],
    skill3: [],
    skill4: [],
    ability1: [],
    ability2: [],
    sprint: [],
    armLength: [],
  };
  private windowReadyActions: AllAction[] = [];
  private windowHighlightedActions: AllAction[] = [];

  destroy() {
    this.cleanUpButtonMountListener();
    this.cleanUpActionPressedListener();
  }

  reset() {
    this.enabled = false;
    this.remainingSystemLock = 0;
    this.queuedAction = null;
    this.windowReadyActions = [];
    this.windowHighlightedActions = [];
    for (const actionId of Object.keys(this.actionCdStates) as AllAction[]) {
      const state = this.actionCdStates[actionId];
      state.remainingCd = 0;
      state.prevRemainingCd = 0;
      state.renderDone = true;
    }
  }

  registerCdRadarHandler(actionId: AllAction, handler: CdRadarHandler) {
    if (actionId in this.cdRadarHandlers) {
      const _handler = (percentage: number) => handler(percentage);
      this.cdRadarHandlers[actionId].push(_handler);
      return () => {
        this.cdRadarHandlers[actionId] = removeFromArray(this.cdRadarHandlers[actionId], _handler);
      };
    }
    return () => {};
  }

  setAdvancedMode(advanced: boolean) {
    this.advancedMode = advanced;
  }

  isAdvancedMode(): boolean {
    return this.advancedMode;
  }

  start() {
    this.updateWindowReadyActions([]);
    this.enabled = true;
    this.remainingSystemLock = 0;
    this.queuedAction = null;
  }

  stop() {
    this.enabled = false;
    this.remainingSystemLock = 0;
    this.queuedAction = null;
  }

  private updateWindowReadyActions(newActions: AllAction[]) {
    const newWindowReadyActions = [...newActions];
    for (const actionId of this.windowReadyActions) {
      if (!newWindowReadyActions.includes(actionId)) {
        useSkillStore.getState().setActionReady(actionId, false);
      }
    }
    for (const actionId of newWindowReadyActions) {
      useSkillStore.getState().setActionReady(actionId, true);
    }
    this.windowReadyActions = newWindowReadyActions;
  }

  private updateWindowHighlightedActions(newActions: AllAction[]) {
    const newWindowHighlightedActions = [...newActions];
    for (const actionId of this.windowHighlightedActions) {
      if (!newWindowHighlightedActions.includes(actionId)) {
        useSkillStore.getState().setActionHighlighted(actionId, false);
      }
    }
    for (const actionId of newWindowHighlightedActions) {
      useSkillStore.getState().setActionHighlighted(actionId, true);
    }
    this.windowHighlightedActions = newWindowHighlightedActions;
  }

  private isSystemLockActive(): boolean {
    return this.remainingSystemLock > 0;
  }

  private isInSystemBufferWindow(): boolean {
    return this.remainingSystemLock <= BUFFER_SEC;
  }

  private isActionCdActive(actionId: AllAction): boolean {
    return this.actionCdStates[actionId].remainingCd > 0;
  }

  private isInActionBufferWindow(actionId: AllAction): boolean {
    return this.actionCdStates[actionId].remainingCd <= BUFFER_SEC;
  }

  private isAbilityEnabled(actionId: AllAction): boolean {
    if (!this.advancedMode && actionId.startsWith('ability')) return false;
    return useSkillStore.getState().actionStates[actionId as AllAction].isReady;
  }

  private canExecuteSkillNow(skillId: AllAction): boolean {
    return !this.isActionCdActive(skillId) && !this.isSystemLockActive();
  }

  private canExecuteAbilityNow(actionId: AllAction): boolean {
    return (
      this.isAbilityEnabled(actionId) &&
      !this.isSystemLockActive() &&
      !this.isActionCdActive(actionId)
    );
  }

  private canQueueSkill(skillId: AllAction): boolean {
    const skillBlocking = !this.isInActionBufferWindow(skillId);
    const systemBlocking = !this.isInSystemBufferWindow();
    return !skillBlocking && !systemBlocking;
  }

  private canQueueAbility(actionId: AllAction): boolean {
    if (!this.isAbilityEnabled(actionId)) return false;
    return this.isInActionBufferWindow(actionId) && this.isSystemLockActive();
  }

  update(delta: number, movement?: Movement | null) {
    if (this.remainingSystemLock > 0) {
      this.remainingSystemLock = Math.max(0, this.remainingSystemLock - delta);
    }
    for (const actionId in this.actionCdStates) {
      const state = this.actionCdStates[actionId as AllAction];
      if (state.prevRemainingCd > 0) {
        state.prevRemainingCd = state.remainingCd;
        state.remainingCd = Math.max(0, state.remainingCd - delta);
      }
    }
    if (this.enabled) {
      if (movement?.tryingAction && !useGameStore.getState().playerDown) {
        const actionId = movement.tryingAction;
        if (actionId.startsWith('skill')) {
          if (this.canExecuteSkillNow(actionId)) {
            this.executeSkillNow(actionId);
            this.queuedAction = null;
          } else if (this.canQueueSkill(actionId)) {
            this.queuedAction = actionId;
          }
        } else {
          if (this.canExecuteAbilityNow(actionId)) {
            this.executeAbilityNow(actionId);
            this.queuedAction = null;
          } else if (this.canQueueAbility(actionId)) {
            this.queuedAction = actionId;
          }
        }
      } else if (this.queuedAction) {
        if (this.queuedAction.startsWith('skill')) {
          if (this.canExecuteSkillNow(this.queuedAction)) {
            this.executeSkillNow(this.queuedAction);
            this.queuedAction = null;
          }
        } else {
          if (this.canExecuteAbilityNow(this.queuedAction)) {
            this.executeAbilityNow(this.queuedAction);
            this.queuedAction = null;
          }
        }
      }
    }
  }

  // Unlimited FPS update for CD radar
  updateRender(alpha: number) {
    for (const actionId in this.actionCdStates) {
      const state = this.actionCdStates[actionId as AllAction];
      if (!state.renderDone) {
        const renderCd =
          state.prevRemainingCd - (state.prevRemainingCd - state.remainingCd) * alpha;
        const progress = renderCd / state.fullCycle;
        this.cdRadarHandlers[actionId as AllAction].forEach(handler => handler(progress));
        if (renderCd <= 0) {
          state.renderDone = true;
        }
      }
    }
  }

  private setGcdState() {
    this.actionCdStates['skill1'].remainingCd = GCD_SEC;
    this.actionCdStates['skill1'].prevRemainingCd = GCD_SEC;
    this.actionCdStates['skill1'].fullCycle = GCD_SEC;
    this.actionCdStates['skill1'].renderDone = false;
    this.actionCdStates['skill2'].remainingCd = GCD_SEC;
    this.actionCdStates['skill2'].prevRemainingCd = GCD_SEC;
    this.actionCdStates['skill2'].fullCycle = GCD_SEC;
    this.actionCdStates['skill2'].renderDone = false;
    this.actionCdStates['skill3'].remainingCd = GCD_SEC;
    this.actionCdStates['skill3'].prevRemainingCd = GCD_SEC;
    this.actionCdStates['skill3'].fullCycle = GCD_SEC;
    this.actionCdStates['skill3'].renderDone = false;
    this.actionCdStates['skill4'].remainingCd = GCD_SEC;
    this.actionCdStates['skill4'].prevRemainingCd = GCD_SEC;
    this.actionCdStates['skill4'].fullCycle = GCD_SEC;
    this.actionCdStates['skill4'].renderDone = false;
  }

  private emitSkillCast(actionId: AllAction, points: number, isBonus: boolean) {
    gameEventSystem.emit('skillCast', { actionId, points, isBonus });
  }

  private emitGainBuffState(buffStates: BuffStateName[]) {
    gameEventSystem.emit('gainBuffState', buffStates);
  }

  private executeSkillNow(actionId: AllAction) {
    playSfx('playerAttack');

    let points = 0;
    let bonus = 0;

    const actionMetadata = ACTION_METADATA[actionId];

    if (actionMetadata.type === 'skill') {
      points = actionMetadata.baseScore;
      const nextCombo = useSkillStore.getState().nextCombo;
      if (nextCombo.includes(actionId)) {
        bonus = actionMetadata.comboBonus;
        points += bonus;
        useSkillStore.getState().setPrevCombo(actionId);
        useSkillStore.getState().setNextCombo(actionMetadata.nextCombo);
        this.updateWindowReadyActions(actionMetadata.makeReady);
        this.updateWindowHighlightedActions(actionMetadata.makeHighlighted);
      } else if (actionMetadata.prevCombo.length === 0) {
        useSkillStore.getState().setPrevCombo(actionId);
        useSkillStore.getState().setNextCombo(actionMetadata.nextCombo);
        this.updateWindowReadyActions(actionMetadata.makeReady);
        this.updateWindowHighlightedActions(actionMetadata.makeHighlighted);
        if (nextCombo.length) {
          useScoreStore.getState().setComboBreak(prev => prev + 1);
        }
      } else {
        useSkillStore.getState().setPrevCombo(null);
        useSkillStore.getState().setNextCombo([]);
        this.updateWindowReadyActions([]);
        this.updateWindowHighlightedActions([]);
        useScoreStore.getState().setComboBreak(prev => prev + 1);
      }

      useSkillStore.getState().setPrevAbility(null);

      useScoreStore.getState().setScore(prev => prev + points);
      useScoreStore.getState().setSkillsCast(prev => prev + 1);

      this.remainingSystemLock = SYSTEM_LOCK_SEC;
      this.setGcdState();

      this.emitSkillCast(actionId, points, bonus > 0);
    }
  }

  private executeAbilityNow(actionId: AllAction) {
    const actionMetadata = ACTION_METADATA[actionId];

    if (actionMetadata && actionMetadata.type === 'ability') {
      playSfx('playerAttack');

      let points = actionMetadata.baseScore;
      const currentCombo = useSkillStore.getState().prevCombo;
      const currentAbility = useSkillStore.getState().prevAbility;
      let isBonus = false;
      let highlighted = [] as AllAction[];

      if (currentCombo || currentAbility) {
        const bonusData = actionMetadata.bonuses.find(({ prevCombo, prevAbility }) => {
          return (
            (!currentCombo || prevCombo === currentCombo) &&
            (!currentAbility || prevAbility === currentAbility)
          );
        });
        if (bonusData) {
          points += bonusData.bonus;
          isBonus = true;
          highlighted = [...highlighted, ...bonusData.makeHighlighted];
        }
      }

      // Update skill state.
      this.updateWindowReadyActions(removeFromArray(this.windowReadyActions, actionId));

      // Update highlighted(combo) actions only if this ability provides a bonus (makes combo).
      if (actionMetadata.bonuses.length > 0) {
        useSkillStore.getState().setPrevAbility(actionId);
        this.updateWindowHighlightedActions(highlighted);
      }

      // Update score.
      if (points > 0) {
        useScoreStore.getState().setScore(prev => prev + points);
      }

      // Update cooldown.
      const cdSec = Math.max(actionMetadata.cdSec, ABILITY_CD_SEC);
      this.remainingSystemLock = SYSTEM_LOCK_SEC;
      this.actionCdStates[actionId].remainingCd = cdSec;
      this.actionCdStates[actionId].prevRemainingCd = cdSec;
      this.actionCdStates[actionId].fullCycle = cdSec;
      this.actionCdStates[actionId].renderDone = false;

      // Gain buff state.
      if (actionMetadata.buffState.length > 0) {
        this.emitGainBuffState(actionMetadata.buffState);
      }

      // Propagate the action.
      if (points > 0) {
        this.emitSkillCast(actionId, points, isBonus);
      }
    }
  }
}

export function getSkillSystem(): SkillSystem {
  if (!skillSystem) {
    skillSystem = new SkillSystem();
  }
  return skillSystem;
}
