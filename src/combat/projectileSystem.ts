import { gameEventSystem } from "@/events/gameEventSystem";
import { GameContext } from "@/gameContext";
import { getBossHitImpactPoint } from "@/mechanics/bossCloneMesh";
import { ThunderBolt } from "@/skills/thunerBolt";

export class ProjectileSystem {
  private thunderBolt: ThunderBolt;

  constructor(private gameContext: GameContext) {
    this.thunderBolt = new ThunderBolt({
      addToScene: obj => this.gameContext.scene?.add(obj),
      removeFromScene: obj => this.gameContext.scene?.remove(obj),
    });
  }

  castThunderBolt(points: number, isBonus: boolean) {
    const boss = this.gameContext.arena?.getCenterBoss();
    const player = this.gameContext.player;
    if (boss && player) {
      const startPos = player.getPosition();
      const endPos = getBossHitImpactPoint(boss, startPos);
      this.thunderBolt.shootbolt(startPos, endPos, () => {
        if (points > 0) {
          this.gameContext.arena?.vibrateBoss();
          this.gameContext.floatingCombatTextManager?.playFloatingCombatText(boss, points, isBonus ? 'bonus' : 'score');
          gameEventSystem.emit('score', { points, isBonus });
        }
      });
    }
  }

  update(now: number, delta: number) {
    this.thunderBolt.update(now, delta);
  }

  updateRender(now: number, delta: number) {
    this.thunderBolt.updateRender(now, delta);
  }
}
