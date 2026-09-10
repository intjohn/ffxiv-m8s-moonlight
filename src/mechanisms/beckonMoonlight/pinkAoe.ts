import { AssignedAoe } from "@/effects/assignedAoe/assignedAoe";
import { EffectCarrier } from "@/types/effectCarrier";

const PINK_AOE_RADIUS = 6.4;
const PINK_AOE_COLOR = 0xbb4488;

export class PinkAoe {
  private aoePool: AssignedAoe;
  private triggerMap: Map<number, (() => void)[]> = new Map();
  private id = 0;

  constructor() {
    this.aoePool = new AssignedAoe({
      radius: PINK_AOE_RADIUS,
      color: PINK_AOE_COLOR,
      hasFlowMark: true,
    });
  }

  assignTo(
    targets: EffectCarrier[],
    postResolvedCb?: () => void,
  ): () => void {
    const triggers: (() => void)[] = [];
    for (const target of targets) {
      triggers.push(this.aoePool.assignTo(target, postResolvedCb));
    }
    const id = this.id++;
    this.triggerMap.set(id, triggers);
    return () => {
      this.triggerMap.delete(id);
    };
  }

  triggerAll(): void {
    for (const triggers of this.triggerMap.values()) {
      for (const trigger of triggers) {
        trigger();
      }
    }
    this.triggerMap.clear();
  }

  update(dt: number): void {
    this.aoePool.update(dt);
  }

  updateRender(alpha: number): void {
    this.aoePool.updateRender(alpha);
  }

  reset(): void {
    this.aoePool.reset();
    this.triggerMap.clear();
  }

  destroy(): void {
    this.aoePool.destroy();
    this.triggerMap.clear();
  }
}
