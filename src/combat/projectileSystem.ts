import { SkillCastEvent } from '@/events/gameEvents';
import { gameEventSystem } from '@/events/gameEventSystem';
import { GameContext } from '@/gameContext';
import { getBossHitImpactPoint } from '@/mechanisms/beckonMoonlight/bossCloneMesh';
import { ThunderBolt } from '@/skills/thunerBolt';

export class ProjectileSystem {
  private thunderBolt: ThunderBolt;
  private cleanUpSkillCastListener = () => {};

  constructor(private gameContext: GameContext) {
    this.thunderBolt = new ThunderBolt({
      addToScene: obj => this.gameContext.scene?.add(obj),
      removeFromScene: obj => this.gameContext.scene?.remove(obj),
    });

    this.cleanUpSkillCastListener = gameEventSystem.on('skillCast', (event: SkillCastEvent) => {
      const { points, isBonus } = event;
      this.castThunderBolt(points, isBonus);
    });
  }

  destroy() {
    this.cleanUpSkillCastListener();
    this.thunderBolt.destroy();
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
          this.gameContext.floatingCombatTextManager?.playFloatingCombatText(
            boss,
            points,
            isBonus ? 'bonus' : 'score',
          );
          gameEventSystem.emit('score', { points, isBonus });
        }
      });
    }
  }

  update(delta: number) {
    this.thunderBolt.update(delta);
  }

  // Unlimited FPS update for all projectile animations
  updateRender(now: number, alpha: number) {
    this.thunderBolt.updateRender(now, alpha);
  }
}
