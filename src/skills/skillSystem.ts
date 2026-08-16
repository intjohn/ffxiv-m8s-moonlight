import { BarButtonHandle } from '@/ui/components/actionBar/BarButton.tsx';
import { playSfx } from '../audio/audioManager.ts';
import { gTimer } from '../events/eventTimer.ts';
import { type AllAction, type AttackAction, ACTION_METADATA } from './actions.ts';
import { gameEventSystem } from '@/events/gameEventSystem.ts';
import { ActionPressedEvent, BarButtonMountEvent } from '@/events/gameEvents.ts';
import type { Movement } from '../controls/inputManager.ts';
import { GameContext } from '@/gameContext.ts';
import { useScoreStore } from '@/store/scoreStore.ts';
import { useSkillStore } from '@/store/skillStore.ts';
import { removeFromArray } from '@/utils/utils.ts';

export type SkillId = 1 | 2 | 3 | 4;
export type AbilityId = 1 | 2;

export interface SkillStats {
  score: number;
  combo: number;
  maxCombo: number;
  skillsUsed: number;
  comboBonusPoints: number;
}

export interface AbilityUiSlot {
  enabled: boolean;
  highlighted: boolean;
  cdProgress: number;
  cdActive: boolean;
}

export interface SkillUiState {
  combo: number;
  nextSkill: SkillId;
  gcdProgress: number;
  gcdActive: boolean;
  enabled: boolean;
  advancedMode: boolean;
  ability1: AbilityUiSlot;
  ability2: AbilityUiSlot;
}

export type QueuedAction =
  | { kind: 'skill'; id: SkillId }
  | { kind: 'ability'; id: AbilityId };

const actionMap = {
  skill1: 1,
  skill2: 2,
  skill3: 3,
  skill4: 4,
  ability1: 1,
  ability2: 2,
} as const satisfies Record<AttackAction, SkillId | AbilityId>;

const GCD_SEC = 2.5;
const ABILITY_CD_SEC = 0.3;
const SYSTEM_LOCK_SEC = 0.5;
const BUFFER_SEC = 0.5;
const BASE_POINTS = 10;
const COMBO_BONUS: Record<SkillId, number> = {
  1: 0,
  2: 3,
  3: 5,
  4: 7,
};

export class SkillSystem {
  private enabled = false;
  private advancedMode = false;
  private gcdEndsAt = 0;
  private systemLockEndsAt = 0;
  private abilityCdEndsAt: Record<AbilityId, number> = { 1: 0, 2: 0 };
  private queuedAction: QueuedAction | null = null;
  private buttonHandlers: Record<AllAction, BarButtonHandle | null> = {
    skill1: null,
    skill2: null,
    skill3: null,
    skill4: null,
    ability1: null,
    ability2: null,
    jump: null,
    zoomTrigger: null,
  };
  private cleanUpButtonMountListener = () => {};
  private cleanUpActionPressedListener = () => {};

  constructor(private gameContext: GameContext) {
    this.cleanUpButtonMountListener = gameEventSystem.on('barButtonMount', (event: BarButtonMountEvent) => {
      const { actionId, handle } = event;
      this.buttonHandlers[actionId] = handle;
    });
    this.cleanUpActionPressedListener = gameEventSystem.on('actionPressed', (event: ActionPressedEvent) => {
      if (!this.enabled) return;
      const { actionId } = event;
      this.buttonHandlers[actionId]?.setPressed();
    });
  }

  destroy() {
    this.cleanUpButtonMountListener();
    this.cleanUpActionPressedListener();
  }

  setAdvancedMode(advanced: boolean) {
    this.advancedMode = advanced;
  }

  isAdvancedMode(): boolean {
    return this.advancedMode;
  }

  start() {
    this.enabled = true;
    this.gcdEndsAt = 0;
    this.systemLockEndsAt = 0;
    this.abilityCdEndsAt = { 1: 0, 2: 0 };
    this.queuedAction = null;
  }

  stop() {
    this.enabled = false;
    this.gcdEndsAt = 0;
    this.systemLockEndsAt = 0;
    this.abilityCdEndsAt = { 1: 0, 2: 0 };
    this.queuedAction = null;
  }

  /** 0 = ready, 1 = just started GCD; decreases toward 0 as GCD completes. */
  getGcdProgress(now: number): number {
    if (now >= this.gcdEndsAt) return 0;
    const remaining = this.gcdEndsAt - now;
    return Math.min(1, remaining / GCD_SEC);
  }

  isGcdActive(now: number): boolean {
    return now < this.gcdEndsAt;
  }

  private isSystemLockActive(now: number): boolean {
    return now < this.systemLockEndsAt;
  }

  private isAbilityCdActive(id: AbilityId, now: number): boolean {
    return now < this.abilityCdEndsAt[id];
  }

  private getGcdRemaining(now: number): number {
    return Math.max(0, this.gcdEndsAt - now);
  }

  private getSystemLockRemaining(now: number): number {
    return Math.max(0, this.systemLockEndsAt - now);
  }

  private isInSkillBufferWindow(now: number): boolean {
    return this.isGcdActive(now) && this.getGcdRemaining(now) <= BUFFER_SEC;
  }

  private isInSystemBufferWindow(now: number): boolean {
    return this.isSystemLockActive(now) && this.getSystemLockRemaining(now) <= BUFFER_SEC;
  }

  private isAbilityEnabled(id: AbilityId): boolean {
    if (!this.advancedMode) return false;
    return useSkillStore.getState().abilitiesReady.includes(`ability${id}` as AttackAction);
  }

  private canExecuteSkillNow(now: number): boolean {
    return (
      !this.isGcdActive(now) &&
      !this.isSystemLockActive(now)
    );
  }

  private canExecuteAbilityNow(id: AbilityId, now: number): boolean {
    return (
      this.isAbilityEnabled(id) &&
      !this.isSystemLockActive(now) &&
      !this.isAbilityCdActive(id, now)
    );
  }

  private canQueueSkill(now: number): boolean {
    if (this.canExecuteSkillNow(now)) return false;
    const skillBlocking = this.isGcdActive(now) && !this.isInSkillBufferWindow(now);
    const systemBlocking = this.isSystemLockActive(now) && !this.isInSystemBufferWindow(now);
    return !skillBlocking && !systemBlocking;
  }

  private canQueueAbility(id: AbilityId, now: number): boolean {
    if (!this.advancedMode || !this.isAbilityEnabled(id)) return false;
    if (this.canExecuteAbilityNow(id, now)) return false;
    if (this.isAbilityCdActive(id, now)) return false;
    const systemBlocking = this.isSystemLockActive(now) && !this.isInSystemBufferWindow(now);
    return !systemBlocking;
  }

  update(now: number, _delta: number, movement: Movement | null) {
    if (this.enabled) {
      if (movement?.tryingAttack && !!this.gameContext.player && !this.gameContext.player.getIsDown()) {
        if (movement.tryingAttack.startsWith('skill')) {
          const skillId = actionMap[movement.tryingAttack as `skill${SkillId}`];
          if (this.canExecuteSkillNow(now)) {
            this.executeSkillNow(skillId, now);
            this.queuedAction = null;
          } else if (this.canQueueSkill(now)) {
            this.queuedAction = { kind: 'skill', id: skillId };
          }
        } else {
          const abilityId = actionMap[movement.tryingAttack as `ability${AbilityId}`];
          if (this.canExecuteAbilityNow(abilityId, now)) {
            this.executeAbilityNow(abilityId, now);
            this.queuedAction = null;
          } else if (this.canQueueAbility(abilityId, now)) {
            this.queuedAction = { kind: 'ability', id: abilityId };
          }
        }
      } else if (this.queuedAction) {
        if (this.queuedAction.kind === 'skill') {
          if (this.canExecuteSkillNow(now)) {
            this.executeSkillNow(this.queuedAction.id, now);
            this.queuedAction = null;
          }
        } else {
          if (this.canExecuteAbilityNow(this.queuedAction.id, now)) {
            this.executeAbilityNow(this.queuedAction.id, now);
            this.queuedAction = null;
          }
        }
      }
    }
  }

  updateRender(now: number) {
    let gcdProgress = null;
    let a1Progress = null;
    let a2Progress = null;
    if (this.gcdEndsAt) {
      if (this.gcdEndsAt <= now) {
        this.gcdEndsAt = 0;
        gcdProgress = 0;
      } else {
        gcdProgress = Math.max(0, this.gcdEndsAt - now) / GCD_SEC;
      }
    }
    if (this.abilityCdEndsAt[1]) {
      if (this.abilityCdEndsAt[1] <= now) {
        this.abilityCdEndsAt[1] = 0;
        a1Progress = 0;
      } else {
        a1Progress = Math.max(0, this.abilityCdEndsAt[1] - now) / ABILITY_CD_SEC;
      }
    }
    if (this.abilityCdEndsAt[2]) {
      if (this.abilityCdEndsAt[2] <= now) {
        this.abilityCdEndsAt[2] = 0;
        a2Progress = 0;
      } else {
        a2Progress = Math.max(0, this.abilityCdEndsAt[2] - now) / ABILITY_CD_SEC;
      }
    }
    if (gcdProgress !== null || a1Progress !== null || a2Progress !== null) {
      gameEventSystem.emit('setBarButtonCd', gcdProgress, a1Progress, a2Progress);
    }
  }

  executeSkill(skill: SkillId): boolean {
    if (!this.enabled) return false;

    const now = gTimer.getElapsed();

    if (this.canExecuteSkillNow(now)) {
      this.queuedAction = null;
      this.executeSkillNow(skill, now);
      return true;
    }
    if (this.canQueueSkill(now)) {
      this.queuedAction = { kind: 'skill', id: skill };
    }
    return false;
  }

  executeAbility(ability: AbilityId): boolean {
    if (!this.enabled || !this.advancedMode) return false;

    const now = gTimer.getElapsed();

    if (this.canExecuteAbilityNow(ability, now)) {
      this.queuedAction = null;
      this.executeAbilityNow(ability, now);
      return true;
    }
    if (this.canQueueAbility(ability, now)) {
      this.queuedAction = { kind: 'ability', id: ability };
    }
    return false;
  }

  private executeSkillNow(skill: SkillId, now: number) {
    playSfx('playerAttack');

    let points = BASE_POINTS;
    let bonus = 0;
    // const prevCombo = this.stats.combo;

    const actionId = `skill${skill}` as AttackAction;
    const actionMetadata = ACTION_METADATA[actionId];

    if (actionMetadata.type === 'skill') {
      if (useSkillStore.getState().nextCombo.includes(actionId)) {
        bonus = COMBO_BONUS[skill];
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
      } else {
        useSkillStore.getState().setPrevCombo(null);
        useSkillStore.getState().setNextCombo([]);
        useSkillStore.getState().setAbilitiesReady([]);
        useSkillStore.getState().setAbilitiesHighlighted([]);
      }

      useSkillStore.getState().setPrevAbility(null);

      useScoreStore.getState().setScore(prev => prev + points);
      useScoreStore.getState().setSkillsCast(prev => prev + 1);

      this.gcdEndsAt = now + GCD_SEC;
      this.systemLockEndsAt = now + SYSTEM_LOCK_SEC;

      this.playActionPostEffect(points, bonus > 0);
    }
  }

  private executeAbilityNow(ability: AbilityId, now: number) {
    const actionId = `ability${ability}` as AttackAction;
    const actionMetadata = ACTION_METADATA[actionId];

    console.log(`executeAbilityNow ${actionId}`);

    if (actionMetadata && actionMetadata.type === 'ability') {
      playSfx('playerAttack');

      let points = actionMetadata.baseScore;
      const currentCombo = useSkillStore.getState().prevCombo;
      const currentAbility = useSkillStore.getState().prevAbility;
      let isBonus = false;
      let postEffect = null;

      if (currentCombo || currentAbility) {
        const bonusData = actionMetadata.bonuses.find(({ prevCombo, prevAbility }) => {
          return (!currentCombo || prevCombo === currentCombo) && (!currentAbility || prevAbility === currentAbility);
        });
        if (bonusData) {
          points += bonusData.bonus;
          isBonus = true;
        }
        postEffect = actionMetadata.postEffects.find(({ prevCombo }) => prevCombo === currentCombo);
      }

      // Update skill state.
      useSkillStore.getState().setPrevAbility(actionId);
      useSkillStore.getState().setAbilitiesReady(prev => removeFromArray(prev, actionId));
      if (postEffect) {
        useSkillStore.getState().setAbilitiesHighlighted(postEffect.makeHighlighted);
      }

      // Update score.
      useScoreStore.getState().setScore(prev => prev + points);

      // Update cooldown.
      this.abilityCdEndsAt[ability] = now + ABILITY_CD_SEC;
      this.systemLockEndsAt = now + SYSTEM_LOCK_SEC;

      // Propagate the action.
      this.playActionPostEffect(points, isBonus);
    }
  }

  private playActionPostEffect(points: number, isBonus: boolean) {
    const player = this.gameContext.player;
    if (!player) return;

    player.playSkillSwing();
    this.gameContext.projectileSystem?.castThunderBolt(points, isBonus);
  }
}
