import type { PartyRoleName } from "@/party/partyRole";
import type { AllAction, AttackAction } from "@/skills/actions";
import type { BarButtonHandle } from "@/ui/components/actionBar/BarButton";

export interface DamageResolveEvent {
  ole: string;
  amount: number;
  source: string;
  fromRole?: string;
  shareCount?: number;
}

export interface HotbarClickEvent {
  actionId: AttackAction;
}

export interface BarButtonMountEvent {
  actionId: AllAction;
  handle: BarButtonHandle | null;
}

export interface ActionPressedEvent {
  actionId: AllAction;
}

export interface SkillCastEvent {
  actionId: AttackAction;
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
  'damageResolve': DamageResolveEvent;
  'hotbarClick': HotbarClickEvent;
  'barButtonMount': BarButtonMountEvent;
  'actionPressed': ActionPressedEvent;
  'skillCast': SkillCastEvent;
  'score': ScoreEvent;
  'updatePartyHp': [role: PartyRoleName, hp: number];
  'setBarButtonHighlight': AttackAction[];
  'setBarButtonReady': AttackAction[];
  'setBarButtonCd': [gcd: number | null, a1cd: number | null, a2cd: number | null];
  'counterAnimationScore': CounterAnimationScoreEvent;
}
