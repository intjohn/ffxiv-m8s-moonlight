import { MillennialDecayStrategy } from '@/mechanisms/millennialDecay/strategies';
import { type PartyRoleName } from '@/party/partyRole';

export type RoleOrder = [PartyRoleName, PartyRoleName, PartyRoleName, PartyRoleName];

export type PositionHintProps = {
  playerRole: PartyRoleName;
  strategy: MillennialDecayStrategy;
  className?: string;
};
