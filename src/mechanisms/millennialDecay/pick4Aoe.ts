import type { Character } from '@/character/character';
import { AssignedAoe } from '@/effects/assignedAoe/assignedAoe';
import { canvasTicker, logicTicker } from '@/ticker/ticker';
import { type PartyRoleName } from '@/party/partyRole';

export const AOE_RADIUS = 6.4;

const DAMAGE_AMOUNT = 7000;

export interface Pick4AoeOptions {
  onDamage?: (source: Character, targets: Character[]) => void;
}

export class Pick4Aoe {
  private aoePool: AssignedAoe;
  private triggerCallback: (() => void) | null = null;
  private destroyed = false;
  private onDamage: ((source: Character, targets: Character[]) => void) | null = null;

  private cleanupLogicUpdate: (() => void) | null = null;
  private cleanupAnimation: (() => void) | null = null;

  constructor(
    private readonly characters: Character[],
    options: Pick4AoeOptions = {},
  ) {
    this.aoePool = new AssignedAoe({
      radius: AOE_RADIUS,
      color: 0xfcac56,
      hasFlowMark: true,
    });

    this.onDamage = options.onDamage ?? null;

    this.cleanupLogicUpdate = logicTicker.add(({ delta }) => this.aoePool.update(delta));
    this.cleanupAnimation = canvasTicker.add(({ alpha }) => this.aoePool.updateRender(alpha));
  }

  public assignTo(targets: Character[]) {
    if (this.destroyed) return;
    const triggers: (() => void)[] = [];
    for (const target of targets) {
      triggers.push(
        this.aoePool.assignTo(target, area => {
          if (!area) return;
          const targetsHit = this.characters.filter(
            c => area.isInArea(c.getPosition()) && !c.getIsDown(),
          );
          for (const c of targetsHit) {
            c.takeDamage(DAMAGE_AMOUNT);
          }
          this.onDamage?.(target, targetsHit);
        }),
      );
    }
    this.triggerCallback = () => {
      triggers.forEach(trigger => trigger());
    };
  }

  public trigger() {
    if (this.destroyed) return;
    if (this.triggerCallback) this.triggerCallback();
    this.triggerCallback = null;
  }

  public destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.aoePool.destroy();
    this.triggerCallback = null;
    if (this.cleanupLogicUpdate) {
      logicTicker.remove(this.cleanupLogicUpdate);
      this.cleanupLogicUpdate = null;
    }
    if (this.cleanupAnimation) {
      canvasTicker.remove(this.cleanupAnimation);
      this.cleanupAnimation = null;
    }
  }
}
