import type { PartyRoleName } from '@/party/partyRole';
import type { AllAction, GamepadButtonAction } from '@/skills/actions';
import type { BuffStateName } from '@/skills/buffState';

export interface DamageResolveEvent {
  ole: string;
  amount: number;
  source: string;
  fromRole?: string;
  shareCount?: number;
}

export interface HotbarClickEvent {
  actionId: AllAction;
}

export interface ActionPressedEvent {
  actionId: AllAction | GamepadButtonAction;
}

export interface SkillCastEvent {
  actionId: AllAction;
  isBonus: boolean;
  points: number;
}

export interface ScoreEvent {
  points: number;
  isBonus: boolean;
}

export interface CounterAnimationScoreEvent {
  score: number;
}

export interface GameEventMap {
  damageResolve: DamageResolveEvent;
  hotbarClick: HotbarClickEvent;
  actionPressed: ActionPressedEvent;
  skillCast: SkillCastEvent;
  score: ScoreEvent;
  updatePartyHp: [role: PartyRoleName, hp: number];
  counterAnimationScore: CounterAnimationScoreEvent;
  gainBuffState: [buffStates: BuffStateName[]];
  removeBuffState: [buffStates: BuffStateName[]];
}
