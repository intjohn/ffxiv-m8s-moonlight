import { Character } from '@/character/character';
import { Timeline } from '@/types/timeline';
import * as THREE from 'three';
import { KnockBackFromBoss } from './knockBackFromBoss';
import { Arena } from '@/scene/arena';
import { Pick4Aoe } from './pick4Aoe';
import {
  LineWolfHeads,
  ATTACK_INTERVAL as LINE_WOLF_ATTACK_INTERVAL,
  TELEGRAPH_DURATION as LINE_WOLF_TELEGRAPH_DURATION,
  TELEGRAPH_HIDE_DURATION as LINE_WOLF_TELEGRAPH_HIDE_DURATION,
} from './lineWolfHeads';
import { PizzaTowers } from './pizzaTowers';
import { eventTimer } from '@/events/eventTimer';
import { NpcStrategy } from './npcStrategy';
import { MillennialDecayEventSystem } from './millennialDecayEvents';
import { MILLENNIAL_DECAY_STRATEGY_IDS, type MillennialDecayStrategy } from './strategies';
import { FaultManager } from '@/faults/faultManager';
import { FaultMonitor } from './faultMonitor';
import { millennialDecayOptionDefs, type MillennialDecayOptions } from './options';
import { defineTimeline } from '@/mechanisms/defineTimeline';

const LINE_WOLF_ATTACK_ANIMATION_DELAY =
  LINE_WOLF_TELEGRAPH_DURATION + LINE_WOLF_TELEGRAPH_HIDE_DURATION;

const HEAL_AMOUNT = 6000;

type MillennialDecayStage = 'patch1Aoe' | 'patch2Aoe';

export class MillennialDecayTimeline implements Timeline {
  private patch1AoeTargets: Character[] = [];
  private patch2AoeTargets: Character[] = [];
  private completeResolver: (() => void) | null = null;
  private timeoutIds: number[] = [];
  private destroyed = false;
  private stage: MillennialDecayStage = 'patch1Aoe';

  private knockBack: KnockBackFromBoss;
  private pick4Aoe: Pick4Aoe;
  private lineWolfAttack: LineWolfHeads;
  private pizzaTowers: PizzaTowers;

  private timelineEvents: MillennialDecayEventSystem;
  private npcStrategy: NpcStrategy;
  private faultMonitor?: FaultMonitor;

  constructor(
    private scene: THREE.Scene,
    private characters: Character[],
    private arena: Arena,
    private strategy: MillennialDecayStrategy,
    faultManager?: FaultManager,
    options?: MillennialDecayOptions,
  ) {
    const dpsFirst = options?.aoeAssignmentPattern
      ? options.aoeAssignmentPattern === 'dpsFirst'
      : Math.random() < 0.5;

    const npcCharacters: Character[] = [];
    let player: Character | null = null;

    for (const character of characters) {
      if (dpsFirst === character.getRole().startsWith('D')) {
        this.patch1AoeTargets.push(character);
      } else {
        this.patch2AoeTargets.push(character);
      }
      if (!character.getIsPlayer()) npcCharacters.push(character);
      else player = character;
    }

    this.timelineEvents = new MillennialDecayEventSystem();
    this.npcStrategy = new NpcStrategy(npcCharacters, this.timelineEvents, this.strategy);

    if (faultManager && player) {
      this.faultMonitor = new FaultMonitor(this.timelineEvents, strategy, player, faultManager);
    }

    this.knockBack = new KnockBackFromBoss({
      scene: this.scene,
      characters: this.characters,
      arena: this.arena,
    });

    this.pick4Aoe = new Pick4Aoe(this.characters, this.scene, {
      onDamage: (source, targets) => {
        this.timelineEvents.emit(
          this.stage === 'patch1Aoe' ? 'patch1AoeDamaged' : 'patch2AoeDamaged',
          {
            source,
            targets,
          },
        );
      },
    });

    this.lineWolfAttack = new LineWolfHeads({
      characters: this.characters,
      arena: this.arena,
      scene: this.scene,
      onLineAoeResolved: (index, targets) => {
        this.timelineEvents.emit('lineAoeResolved', { index, targets });
      },
      forceDirection: options?.lineWolfDirection,
      forceStartPosition: options?.lineWolfStartPosition,
    });

    const tetherPatch1Group = options?.tetherAssignment
      ? (options.tetherAssignment === 'dps') === dpsFirst
      : Math.random() < 0.5;

    this.pizzaTowers = new PizzaTowers({
      characters: this.characters,
      arena: this.arena,
      scene: this.scene,
      tetherTargets: tetherPatch1Group ? this.patch1AoeTargets : this.patch2AoeTargets,
      onTowerResolved: (index, stepped, towerPosition) => {
        this.timelineEvents.emit('pizzaTowerResolved', { index, stepped, towerPosition });
      },
      onPizzaBurst: (tetheredTarget, damageTargets, isEnhanced) => {
        this.timelineEvents.emit('pizzaDamaged', { tetheredTarget, damageTargets, isEnhanced });
      },
      forceTowerPosition: options?.towerPositioningPattern,
    });
  }

  play(): Promise<void> {
    if (this.destroyed) return Promise.resolve();
    return new Promise(resolve => {
      this.completeResolver = resolve;
      this.start();
    });
  }

  private start() {
    const wave1KnockbackShowDelay = LINE_WOLF_ATTACK_INTERVAL;
    const patch1AoeShowDelay = LINE_WOLF_ATTACK_INTERVAL * 2;
    const wave1KnockbackFireDelay = LINE_WOLF_ATTACK_INTERVAL * 3.5;
    const patch1AoeFireDelay = wave1KnockbackFireDelay + LINE_WOLF_ATTACK_ANIMATION_DELAY;
    const patch2AoeFireDelay = wave1KnockbackFireDelay + LINE_WOLF_ATTACK_INTERVAL * 3;
    const pizzaTowersShowDelay =
      wave1KnockbackFireDelay + LINE_WOLF_ATTACK_INTERVAL * 4 + LINE_WOLF_ATTACK_ANIMATION_DELAY;
    const healDelay = pizzaTowersShowDelay + 0.8;
    const wave2KockbackFireDelay = pizzaTowersShowDelay + 3.5;
    const pizzaTowersFireDelay = wave2KockbackFireDelay + 2.0;
    const completeDelay = pizzaTowersFireDelay + 3.5;

    this.stage = 'patch1Aoe';
    this.npcStrategy.start();
    this.faultMonitor?.start();

    // Start the line wolf attack
    this.lineWolfAttack.spawn();
    this.timelineEvents.emit('lineWolfHeadStarted', {
      clockwise: this.lineWolfAttack.isClockwise(),
    });

    // Show knockback telegraph
    this.delay(() => {
      this.knockBack.start();
    }, wave1KnockbackShowDelay);

    // Show assigned AOE of patch 1
    this.delay(() => {
      this.pick4Aoe.assignTo(this.patch1AoeTargets);
      this.timelineEvents.emit('patch1AoeAssigned', { targets: this.patch1AoeTargets });
    }, patch1AoeShowDelay);

    // Trigger knockback and the first line wolf head attack
    this.delay(() => {
      this.knockBack.fire();
      this.lineWolfAttack.fire();
    }, wave1KnockbackFireDelay);

    // Trigger patch 1 AOE and assign the patch 2 AOE
    this.delay(() => {
      this.pick4Aoe.trigger();
      this.pick4Aoe.assignTo(this.patch2AoeTargets);
      this.timelineEvents.emit('patch2AoeAssigned', { targets: this.patch2AoeTargets });
    }, patch1AoeFireDelay);

    // Trigger patch 2 AOE
    this.delay(() => {
      this.stage = 'patch2Aoe';
      this.pick4Aoe.trigger();
    }, patch2AoeFireDelay);

    // Heal the party
    this.delay(() => {
      for (const c of this.characters) {
        c.heal(HEAL_AMOUNT);
      }
    }, healDelay);

    // Show pizza towers after the fifth line attack
    this.delay(() => {
      this.pizzaTowers.showUp();
      this.timelineEvents.emit('pizzaTowerStarted', {
        tetherTargets: this.pizzaTowers.getTetherTargets(),
        towerPositions: this.pizzaTowers.getTowerPositions(),
        isTowerDiagonal: this.pizzaTowers.isTowerDiagonal(),
      });
      this.knockBack.start();
    }, pizzaTowersShowDelay);

    // Trigger the second wave knockback
    this.delay(() => {
      this.knockBack.fire();
      this.timelineEvents.emit('wave2KockbackStarted');
    }, wave2KockbackFireDelay);

    // Trigger pizza towers fire
    this.delay(() => {
      this.pizzaTowers.fire();
    }, pizzaTowersFireDelay);

    // Complete the timeline
    this.delay(() => {
      this.stop();
    }, completeDelay);
  }

  private stop() {
    this.npcStrategy.stop();
    this.faultMonitor?.stop();
    this.completeResolver?.();
  }

  private delay(cb: () => void, delay: number) {
    this.timeoutIds.push(eventTimer.setTimeout(cb, delay));
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const timeoutId of this.timeoutIds) {
      eventTimer.clearTimeout(timeoutId);
    }
    this.timeoutIds = [];
    this.lineWolfAttack.destroy();
    this.knockBack.destroy();
    this.pick4Aoe.destroy();
    this.pizzaTowers.destroy();
    this.timelineEvents.destroy();
    this.npcStrategy.stop();
  }
}

export const millennialDecay = defineTimeline({
  id: 'MDecay',
  displayName: '千年風化',
  i18nNs: 'millennialDecay',
  strategies: MILLENNIAL_DECAY_STRATEGY_IDS,
  optionDefs: millennialDecayOptionDefs,
  create(scene, characters, arena, { strategyId, faultManager, timelineOptions }) {
    return new MillennialDecayTimeline(
      scene,
      characters,
      arena,
      strategyId ?? 'Game8',
      faultManager,
      timelineOptions,
    );
  },
});
