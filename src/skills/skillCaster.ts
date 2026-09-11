import { GameContext } from '@/gameContext';
import { gameEventSystem } from '@/events/gameEventSystem';
import { type SkillCastEvent } from '@/events/gameEvents';
import { ThunderBolts } from './thunderBolts/thunderBolts';
import { getBossHitImpactPoint } from '@/mechanisms/beckonMoonlight/bossCloneMesh';

export class SkillCaster {
  private thunderBolts: ThunderBolts;
  private cleanUpSkillCastListener = () => {};

  constructor(private gameContext: GameContext) {
    this.thunderBolts = new ThunderBolts({
      addToScene: obj => this.gameContext.scene?.add(obj),
      removeFromScene: obj => this.gameContext.scene?.remove(obj),
    });

    this.cleanUpSkillCastListener = gameEventSystem.on('skillCast', (event: SkillCastEvent) => {
      const player = this.gameContext.player;
      const boss = this.gameContext.arena?.getCenterBoss();
      if (!player || !boss) return;

      player.playSkillSwing();

      const { points, isBonus } = event;
      this.thunderBolts.shootbolt(
        player.getPosition(),
        getBossHitImpactPoint(boss, player.getPosition()),
        () => {
          if (points > 0) {
            this.gameContext.arena?.vibrateBoss();
            this.gameContext.floatingCombatTextManager?.playFloatingCombatText(
              boss,
              points,
              isBonus ? 'bonus' : 'score',
            );
          }
        },
      );
    });
  }

  update(delta: number) {
    this.thunderBolts.update(delta);
  }

  updateRender(alpha: number) {
    this.thunderBolts.updateRender(alpha);
  }

  destroy() {
    this.cleanUpSkillCastListener();
    this.thunderBolts.destroy();
  }
}
