import { StackAoe } from "@/effects/stackAoe/stackAoe";
import { canvasTicker, logicTicker } from "@/ticker/ticker";
import { EffectCarrier } from "@/types/effectCarrier";

const AOE_RADIUS = 6.4;
const AOE_CIRCLE_COLOR = 0xffffcc;
const AOE_ARROW_COLOR1 = 0xffff88;
const AOE_ARROW_COLOR2 = 0xffcc44;
const AOE_ARROW_COLOR3 = 0xff8800;

export class Stack4Aoe {
  private id = 0;
  private aoePool: StackAoe;
  private triggerMap: Map<number, () => void> = new Map();
  private cleanupLogicUpdate: (() => void) | null = null;
  private cleanupRenderUpdate: (() => void) | null = null;

  constructor() {
    this.aoePool = new StackAoe({
      radius: AOE_RADIUS,
      circleColor: AOE_CIRCLE_COLOR,
      arrowColor1: AOE_ARROW_COLOR1,
      arrowColor2: AOE_ARROW_COLOR2,
      arrowColor3: AOE_ARROW_COLOR3,
    });

    this.cleanupLogicUpdate = logicTicker.add(({ delta }) => this.aoePool.update(delta));
    this.cleanupRenderUpdate = canvasTicker.add(({ alpha }) => this.aoePool.updateRender(alpha));
  }

  assignTo(target: EffectCarrier): () => void {
    const id = this.id++;
    this.triggerMap.set(id, this.aoePool.assignTo(target));
    return () => {
      const found = this.triggerMap.get(id);
      if (!found) return;
      found();
      this.triggerMap.delete(id);
    };
  }

  triggerAll(): void {
    for (const trigger of this.triggerMap.values()) {
      trigger();
    }
    this.triggerMap.clear();
  }

  reset(): void {
    this.aoePool.reset();
    this.triggerMap.clear();
  }

  destroy(): void {
    this.aoePool.destroy();
    this.triggerMap.clear();
    if (this.cleanupLogicUpdate) {
      logicTicker.remove(this.cleanupLogicUpdate);
      this.cleanupLogicUpdate = null;
    }
    if (this.cleanupRenderUpdate) {
      canvasTicker.remove(this.cleanupRenderUpdate);
      this.cleanupRenderUpdate = null;
    }
  }
}
