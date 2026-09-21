import { FaultBase } from '@/faults/faultManager';
import { PartyRoleName } from '@/party/partyRole';
import { MillennialDecayEventSystem } from './millennialDecayEvents';
import { getTowerInChargePosition, MillennialDecayStrategy } from './strategies';
import { Character } from '@/character/character';
import { type FaultManager } from '@/faults/faultManager';

function getI18nKey(key: string) {
  return `millennialDecay:faults.${key}`;
}

class MissTowerFault extends FaultBase {
  constructor() {
    super('missedTower');
  }
}

class AoeMurdererFault extends FaultBase {
  constructor(
    public readonly wave: number,
    public readonly targets: PartyRoleName[],
  ) {
    super('aoeMurderer');
  }
}

class AoeVictimFault extends FaultBase {
  constructor(
    public readonly wave: number,
    public readonly sources: PartyRoleName[],
  ) {
    super('aoeVictim');
  }
}

class HitByLineAoeFault extends FaultBase {
  constructor(public readonly wave: number) {
    super('hitByLineAoe');
  }
}

class PizzaMurdererFault extends FaultBase {
  constructor(public readonly targets: PartyRoleName[]) {
    super('pizzaMurderer');
  }
}

class PizzaVictimFault extends FaultBase {
  constructor(public readonly sources: (PartyRoleName | null)[]) {
    super('pizzaVictim');
  }
}

class EnhancedPizzaDamageFault extends FaultBase {
  constructor() {
    super('enhancedPizzaDamage');
  }
}

export class FaultMonitor {
  private eventListenerCleaners: (() => void)[] = [];
  private countPatch1Aoe: number = 0;
  private countPatch2Aoe: number = 0;
  private countPizzaDamage: number = 0;
  private patch1AoeVictimeSources: PartyRoleName[] = [];
  private patch1AoeMurderTargets: PartyRoleName[] = [];
  private patch2AoeVictimeSources: PartyRoleName[] = [];
  private patch2AoeMurderTargets: PartyRoleName[] = [];
  private towerPositionForPlayer: { x: number; z: number } | null = null;
  private pizzaVictimeSources: (PartyRoleName | null)[] = [];
  private pizzaMurderTargets: PartyRoleName[] = [];

  constructor(
    private readonly timelineEvents: MillennialDecayEventSystem,
    private readonly strategy: MillennialDecayStrategy,
    private readonly player: Character,
    private readonly faultManager: FaultManager,
  ) {
    this.faultManager.registerFaultParser((t, fault) => {
      if (fault instanceof MissTowerFault) {
        return t(getI18nKey('missedTower'));
      }
      if (fault instanceof AoeVictimFault) {
        return t(getI18nKey('aoeVictim'), { wave: fault.wave, sources: fault.sources.join(', ') });
      }
      if (fault instanceof AoeMurdererFault) {
        return t(getI18nKey('aoeMurderer'), {
          wave: fault.wave,
          targets: fault.targets.join(', '),
        });
      }
      if (fault instanceof HitByLineAoeFault) {
        return t(getI18nKey('hitByLineAoe'), { wave: fault.wave });
      }
      if (fault instanceof EnhancedPizzaDamageFault) {
        return t(getI18nKey('enhancedPizzaDamage'));
      }
      if (fault instanceof PizzaVictimFault) {
        const sources = fault.sources.map(s => (s === null ? 'NO_ONE' : s)).join(', ');
        return t(getI18nKey('pizzaVictim'), { sources });
      }
      if (fault instanceof PizzaMurdererFault) {
        const targets = fault.targets.join(', ');
        return t(getI18nKey('pizzaMurderer'), { targets });
      }
      return null;
    });
  }

  start() {
    // Monitor for patch 1 AOE
    this.eventListenerCleaners.push(
      this.timelineEvents.on('patch1AoeDamaged', ({ source, targets }) => {
        if (targets.includes(this.player) && source !== this.player) {
          this.patch1AoeVictimeSources.push(source.getRole());
        }
        if (source === this.player) {
          this.patch1AoeMurderTargets.push(
            ...targets.filter(t => t !== this.player).map(t => t.getRole()),
          );
        }
        this.countPatch1Aoe++;
        if (this.countPatch1Aoe === 4) {
          if (this.patch1AoeVictimeSources.length > 0) {
            this.faultManager.addFault(new AoeVictimFault(1, this.patch1AoeVictimeSources));
          }
          if (this.patch1AoeMurderTargets.length > 0) {
            this.faultManager.addFault(new AoeMurdererFault(1, this.patch1AoeMurderTargets));
          }
          this.patch1AoeVictimeSources = [];
          this.patch1AoeMurderTargets = [];
          this.countPatch1Aoe = 0;
        }
        if (this.player.getIsDown()) this.stop();
      }),
    );
    // Monitor for patch 2 AOE
    this.eventListenerCleaners.push(
      this.timelineEvents.on('patch2AoeDamaged', ({ source, targets }) => {
        if (targets.includes(this.player) && source !== this.player) {
          this.patch2AoeVictimeSources.push(source.getRole());
        }
        if (source === this.player) {
          this.patch2AoeMurderTargets.push(
            ...targets.filter(t => t !== this.player).map(t => t.getRole()),
          );
        }
        this.countPatch2Aoe++;
        if (this.countPatch2Aoe === 4) {
          if (this.patch2AoeVictimeSources.length > 0) {
            this.faultManager.addFault(new AoeVictimFault(2, this.patch2AoeVictimeSources));
          }
          if (this.patch2AoeMurderTargets.length > 0) {
            this.faultManager.addFault(new AoeMurdererFault(2, this.patch2AoeMurderTargets));
          }
          this.patch2AoeVictimeSources = [];
          this.patch2AoeMurderTargets = [];
          this.countPatch2Aoe = 0;
        }
        if (this.player.getIsDown()) this.stop();
      }),
    );
    // Monitor for line AOE
    this.eventListenerCleaners.push(
      this.timelineEvents.on('lineAoeResolved', ({ index, targets }) => {
        if (targets.includes(this.player)) {
          this.faultManager.addFault(new HitByLineAoeFault(index + 1));
          if (this.player.getIsDown()) this.stop();
        }
      }),
    );
    // Monitor for tethering
    this.eventListenerCleaners.push(
      this.timelineEvents.on('pizzaTowerStarted', ({ tetherTargets, towerPositions }) => {
        if (tetherTargets.some(t => t.character === this.player)) return;
        this.towerPositionForPlayer = getTowerInChargePosition(
          this.player.getRole(),
          towerPositions,
          this.strategy,
        );
      }),
    );
    // Monitor for tower stepping
    this.eventListenerCleaners.push(
      this.timelineEvents.on('pizzaTowerResolved', ({ stepped, towerPosition }) => {
        if (!this.towerPositionForPlayer) return;
        if (
          towerPosition.x === this.towerPositionForPlayer.x &&
          towerPosition.z === this.towerPositionForPlayer.z &&
          !this.player.getIsDown() &&
          stepped.length === 0
        ) {
          this.faultManager.addFault(new MissTowerFault());
          if (this.player.getIsDown()) this.stop();
        }
      }),
    );
    // Monitor for fan AOE
    this.eventListenerCleaners.push(
      this.timelineEvents.on('pizzaDamaged', ({ tetheredTarget, damageTargets, isEnhanced }) => {
        if (tetheredTarget === this.player) {
          if (isEnhanced) {
            this.faultManager.addFault(new EnhancedPizzaDamageFault());
          }
          this.pizzaMurderTargets.push(
            ...damageTargets.filter(t => t !== this.player).map(t => t.getRole()),
          );
        } else if (damageTargets.includes(this.player)) {
          this.pizzaVictimeSources.push(tetheredTarget?.getRole() ?? null);
        }
        this.countPizzaDamage++;
        if (this.countPizzaDamage === 4) {
          if (this.pizzaVictimeSources.length > 0) {
            this.faultManager.addFault(new PizzaVictimFault(this.pizzaVictimeSources));
          }
          if (this.pizzaMurderTargets.length > 0) {
            this.faultManager.addFault(new PizzaMurdererFault(this.pizzaMurderTargets));
          }
          this.pizzaVictimeSources = [];
          this.pizzaMurderTargets = [];
          this.countPizzaDamage = 0;
        }
        if (this.player.getIsDown()) this.stop();
      }),
    );
  }

  stop() {
    for (const cleaner of this.eventListenerCleaners) {
      cleaner();
    }
    if (this.patch1AoeVictimeSources.length > 0) {
      this.faultManager.addFault(new AoeVictimFault(1, this.patch1AoeVictimeSources));
    }
    if (this.patch1AoeMurderTargets.length > 0) {
      this.faultManager.addFault(new AoeMurdererFault(1, this.patch1AoeMurderTargets));
    }
    if (this.patch2AoeVictimeSources.length > 0) {
      this.faultManager.addFault(new AoeVictimFault(2, this.patch2AoeVictimeSources));
    }
    if (this.patch2AoeMurderTargets.length > 0) {
      this.faultManager.addFault(new AoeMurdererFault(2, this.patch2AoeMurderTargets));
    }
    if (this.pizzaVictimeSources.length > 0) {
      this.faultManager.addFault(new PizzaVictimFault(this.pizzaVictimeSources));
    }
    if (this.pizzaMurderTargets.length > 0) {
      this.faultManager.addFault(new PizzaMurdererFault(this.pizzaMurderTargets));
    }
    this.eventListenerCleaners = [];
    this.patch1AoeVictimeSources = [];
    this.patch1AoeMurderTargets = [];
    this.patch2AoeVictimeSources = [];
    this.patch2AoeMurderTargets = [];
    this.pizzaVictimeSources = [];
    this.pizzaMurderTargets = [];
    this.towerPositionForPlayer = null;
  }
}
