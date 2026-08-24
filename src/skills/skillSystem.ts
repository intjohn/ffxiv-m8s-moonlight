import { playSfx } from '@/audio/audioManager';
import { type AttackAction, ACTION_METADATA } from '@/skills/actions';
import { gameEventSystem } from '@/events/gameEventSystem';
import type { Movement } from '@/controls/inputManager';
import { useScoreStore } from '@/store/scoreStore';
import { useSkillStore } from '@/store/skillStore';
import { removeFromArray } from '@/utils/utils';
import { useGameStore } from '@/store/gameStore';

export type QueuedAction = AttackAction;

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
  private queuedAction: QueuedAction | null = null;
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
  } satisfies Record<AttackAction, ActionCdState>;
  private cdRadarHandlers: Record<AttackAction, CdRadarHandler[]> = {
    skill1: [],
    skill2: [],
    skill3: [],
    skill4: [],
    ability1: [],
    ability2: [],
  };

  destroy() {
    this.cleanUpButtonMountListener();
    this.cleanUpActionPressedListener();
  }

  registerCdRadarHandler(actionId: AttackAction, handler: CdRadarHandler) {
    const _handler = (percentage: number) => handler(percentage);
    this.cdRadarHandlers[actionId].push(_handler);
    return () => {
      this.cdRadarHandlers[actionId] = removeFromArray(this.cdRadarHandlers[actionId], _handler);
    };
  }

  setAdvancedMode(advanced: boolean) {
    this.advancedMode = advanced;
  }

  isAdvancedMode(): boolean {
    return this.advancedMode;
  }

  start() {
    this.enabled = true;
    this.remainingSystemLock = 0;
    this.queuedAction = null;
  }

  stop() {
    this.enabled = false;
    this.remainingSystemLock = 0;
    this.queuedAction = null;
  }

  private isSystemLockActive(): boolean {
    return this.remainingSystemLock > 0;
  }

  private isInSystemBufferWindow(): boolean {
    return this.remainingSystemLock <= BUFFER_SEC;
  }

  private isSkillCdActive(skillId: AttackAction): boolean {
    return this.actionCdStates[skillId].remainingCd > 0;
  }

  private isInSkillBufferWindow(skillId: AttackAction): boolean {
    return this.actionCdStates[skillId].remainingCd <= BUFFER_SEC;
  }

  private isAbilityCdActive(actionId: AttackAction): boolean {
    return this.actionCdStates[actionId].remainingCd > 0;
  }

  private isInAbilityBufferWindow(actionId: AttackAction): boolean {
    return this.actionCdStates[actionId].remainingCd <= BUFFER_SEC;
  }

  private isAbilityEnabled(actionId: AttackAction): boolean {
    if (!this.advancedMode) return false;
    return useSkillStore.getState().abilitiesReady.includes(actionId);
  }

  private canExecuteSkillNow(skillId: AttackAction): boolean {
    return !this.isSkillCdActive(skillId) && !this.isSystemLockActive();
  }

  private canExecuteAbilityNow(actionId: AttackAction): boolean {
    return (
      this.isAbilityEnabled(actionId) &&
      !this.isSystemLockActive() &&
      !this.isAbilityCdActive(actionId)
    );
  }

  private canQueueSkill(skillId: AttackAction): boolean {
    const skillBlocking = !this.isInSkillBufferWindow(skillId);
    const systemBlocking = !this.isInSystemBufferWindow();
    return !skillBlocking && !systemBlocking;
  }

  private canQueueAbility(actionId: AttackAction): boolean {
    if (!this.advancedMode || !this.isAbilityEnabled(actionId)) return false;
    return this.isInAbilityBufferWindow(actionId) && this.isSystemLockActive();
  }

  update(delta: number, movement?: Movement | null) {
    if (this.remainingSystemLock > 0) {
      this.remainingSystemLock = Math.max(0, this.remainingSystemLock - delta);
    }
    for (const actionId in this.actionCdStates) {
      const state = this.actionCdStates[actionId as AttackAction];
      if (state.prevRemainingCd > 0) {
        state.prevRemainingCd = state.remainingCd;
        state.remainingCd = Math.max(0, state.remainingCd - delta);
      }
    }
    if (this.enabled) {
      if (movement?.tryingAttack && !useGameStore.getState().playerDown) {
        const actionId = movement.tryingAttack;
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
      const state = this.actionCdStates[actionId as AttackAction];
      if (!state.renderDone) {
        const renderCd =
          state.prevRemainingCd - (state.prevRemainingCd - state.remainingCd) * alpha;
        const progress = renderCd / state.fullCycle;
        this.cdRadarHandlers[actionId as AttackAction].forEach(handler => handler(progress));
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

  private executeSkillNow(actionId: AttackAction) {
    playSfx('playerAttack');

    let points = 0;
    let bonus = 0;
    // const prevCombo = this.stats.combo;

    const actionMetadata = ACTION_METADATA[actionId];

    if (actionMetadata.type === 'skill') {
      points = actionMetadata.baseScore;
      const nextCombo = useSkillStore.getState().nextCombo;
      if (nextCombo.includes(actionId)) {
        bonus = actionMetadata.comboBonus;
        points += bonus;
        useSkillStore.getState().setPrevCombo(actionId);
        useSkillStore.getState().setNextCombo(actionMetadata.nextCombo);
        useSkillStore.getState().setAbilitiesReady(actionMetadata.makeReady);
        useSkillStore.getState().setAbilitiesHighlighted(actionMetadata.makeHighlighted);
      } else if (actionMetadata.prevCombo.length === 0) {
        useSkillStore.getState().setPrevCombo(actionId);
        useSkillStore.getState().setNextCombo(actionMetadata.nextCombo);
        useSkillStore.getState().setAbilitiesReady(actionMetadata.makeReady);
        useSkillStore.getState().setAbilitiesHighlighted(actionMetadata.makeHighlighted);
        if (nextCombo.length) {
          useScoreStore.getState().setComboBreak(prev => prev + 1);
        }
      } else {
        useSkillStore.getState().setPrevCombo(null);
        useSkillStore.getState().setNextCombo([]);
        useSkillStore.getState().setAbilitiesReady([]);
        useSkillStore.getState().setAbilitiesHighlighted([]);
        useScoreStore.getState().setComboBreak(prev => prev + 1);
      }

      useSkillStore.getState().setPrevAbility(null);

      useScoreStore.getState().setScore(prev => prev + points);
      useScoreStore.getState().setSkillsCast(prev => prev + 1);

      this.remainingSystemLock = SYSTEM_LOCK_SEC;
      this.setGcdState();

      gameEventSystem.emit('skillCast', { actionId, points, isBonus: bonus > 0 });
    }
  }

  private executeAbilityNow(actionId: AttackAction) {
    const actionMetadata = ACTION_METADATA[actionId];

    if (actionMetadata && actionMetadata.type === 'ability') {
      playSfx('playerAttack');

      let points = actionMetadata.baseScore;
      const currentCombo = useSkillStore.getState().prevCombo;
      const currentAbility = useSkillStore.getState().prevAbility;
      let isBonus = false;
      let highlighted = [] as AttackAction[];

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
      useSkillStore.getState().setPrevAbility(actionId);
      useSkillStore.getState().setAbilitiesReady(prev => removeFromArray(prev, actionId));
      useSkillStore.getState().setAbilitiesHighlighted(highlighted);

      // Update score.
      useScoreStore.getState().setScore(prev => prev + points);

      // Update cooldown.
      this.remainingSystemLock = SYSTEM_LOCK_SEC;
      this.actionCdStates[actionId].remainingCd = ABILITY_CD_SEC;
      this.actionCdStates[actionId].prevRemainingCd = ABILITY_CD_SEC;
      this.actionCdStates[actionId].fullCycle = ABILITY_CD_SEC;
      this.actionCdStates[actionId].renderDone = false;

      // Propagate the action.
      gameEventSystem.emit('skillCast', { actionId, points, isBonus });
    }
  }
}

export function getSkillSystem(): SkillSystem {
  if (!skillSystem) {
    skillSystem = new SkillSystem();
  }
  return skillSystem;
}
