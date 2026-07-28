export interface DamageResolveEvent {
  ole: string;
  amount: number;
  source: string;
  fromRole?: string;
  shareCount?: number;
}

export interface GlobalEventMap {
  'damageResolve': DamageResolveEvent;
}
