import { Character } from '@/character/character';
import { PizzaSlice } from '@/effects/pizzaSlice/pizzaSlice';
import { Tower } from '@/effects/tower/tower';
import { Arena } from '@/scene/arena';
import * as THREE from 'three';
import { WolfHead } from './wolfHead';
import { ShuttleOctahedron } from '@/effects/shuttleOctahedron/shuttleOctahedron';
import { WaveTether } from '@/effects/waveTether/waveTether';
import { PillarExplosion } from '@/effects/pillarExplosion/pillarExplosion';
import { logicTicker } from '@/ticker/ticker';
import { MillennialDecayOptions } from '@/mechanisms/timelineOptions';
import { playSfx } from '@/audio/audioManager';

const WOLF_HEAD_COLOR = 0xbcf5aa;
const WOLF_HEAD_SIZE = 2.5;
const WOLF_HEAD_ALTITUDE = 2;

const TOWER_DISTANCE = 7;
const TOWER_CIRCLE_RADIUS = 3;
const WOLF_DISTANCE = 7;

const HEAD_FADE_OUT_DELAY = 0.8;

const AOE_ANGLE = Math.PI / 6;
const AOE_TELEGRAPH_COLOR = 0xfcac56;
const AOE_BURST_COLOR = 0xdeffaa;

const TOWER_CIRCLE_COLOR = 0xfc8626;
const TOWER_RING_COLOR = 0xffc130;
const TOWER_PILLAR_COLOR = 0xfadd1e;

const TETHER_COLOR = 0xd44c8a;
const TETHER_ENHANCED_COLOR = 0xaa2260;
const TETHER_ENHANCED_THRESHOLD = 8;

const TOWER_EXPLOSION_COLOR1 = 0xbcf5aa;
const TOWER_EXPLOSION_COLOR2 = 0xdeffaa;
const TOWER_EXPLOSION_COLOR3 = 0xefffdf;

const PIZZA_DAMAGE_AMOUNT = 7000;
const ENHANCED_PIZZA_DAMAGE_AMOUNT = 14000;
const TOWER_STEP_DAMAGE_AMOUNT = 7000;
const TOWER_BURST_DAMAGE_AMOUNT = 14000;

export interface PizzaTowersProps {
  characters: Character[];
  arena: Arena;
  scene: THREE.Scene;
  tetherTargets: Character[];
  onTowerResolved?: (
    towerIndex: number,
    stepped: Character[],
    towerPosition: { x: number; z: number },
  ) => void;
  onPizzaBurst?: (
    tetheredTarget: Character | null,
    damageTargets: Character[],
    isEnhanced: boolean,
  ) => void;
  forceTowerPosition?: MillennialDecayOptions['towerPositioningPattern'];
}

type WolfHeadData = {
  octahedron: ShuttleOctahedron;
  aoe: PizzaSlice;
  head: WolfHead;
  position: THREE.Vector3;
  angle: number;
  tetherTarget: Character | null;
  tether: WaveTether;
};

type TowerData = {
  tower: Tower;
  position: THREE.Vector3;
  explosion: PillarExplosion;
};

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export class PizzaTowers {
  private readonly characters: Character[];
  private readonly scene: THREE.Scene;
  private destroyed = false;
  private burst = false;
  private wolfStartAngle: number;

  private wolfHeads: WolfHeadData[] = [];
  private towers: TowerData[] = [];
  private cleanupLogicUpdate: (() => void) | null = null;
  private onTowerResolved:
    | ((towerIndex: number, stepped: Character[], towerPosition: { x: number; z: number }) => void)
    | null = null;
  private onPizzaBurst:
    | ((tetheredTarget: Character | null, damageTargets: Character[], isEnhanced: boolean) => void)
    | null = null;

  constructor(props: PizzaTowersProps) {
    const { characters, arena, scene, forceTowerPosition } = props;
    this.onTowerResolved = props.onTowerResolved || null;
    this.onPizzaBurst = props.onPizzaBurst || null;
    this.characters = characters;
    this.scene = scene;

    const wolfsInCross = forceTowerPosition ? forceTowerPosition === 'corner' : Math.random() < 0.5;
    this.wolfStartAngle = wolfsInCross ? 0 : -Math.PI / 4;

    const towerstartAngle = this.wolfStartAngle + Math.PI / 4;
    const aoeLength = (arena.getFieldRadius() + WOLF_DISTANCE) * 1.2;
    const angleStep = Math.PI / 2;

    const shuffledTetherTargets = shuffleArray(props.tetherTargets);

    for (let i = 0; i < 4; i++) {
      const wolfPositionAngle = this.wolfStartAngle + i * angleStep;
      const octahedron = new ShuttleOctahedron(WOLF_HEAD_COLOR, WOLF_HEAD_SIZE);
      const aoe = new PizzaSlice(aoeLength, AOE_ANGLE, AOE_TELEGRAPH_COLOR, AOE_BURST_COLOR);
      const tetherTarget = shuffledTetherTargets[i] || null;
      const tether = new WaveTether(TETHER_COLOR, TETHER_ENHANCED_COLOR, TETHER_ENHANCED_THRESHOLD);
      const head = new WolfHead({
        head: octahedron,
        aoe,
        fadeOutDelay: HEAD_FADE_OUT_DELAY,
        onBurst: () => this.handleBurst(),
        onShownUp: () => {
          if (tetherTarget && !this.destroyed) {
            tether.attach(scene, head, tetherTarget);
          }
          if (!this.cleanupLogicUpdate) {
            this.cleanupLogicUpdate = logicTicker.add(() => this.updateTethering());
          }
        },
      });
      this.wolfHeads.push({
        octahedron,
        aoe,
        head,
        position: new THREE.Vector3(
          Math.sin(wolfPositionAngle) * WOLF_DISTANCE,
          WOLF_HEAD_ALTITUDE,
          Math.cos(wolfPositionAngle) * WOLF_DISTANCE,
        ),
        angle: wolfPositionAngle + Math.PI,
        tetherTarget,
        tether,
      });

      const towerPositionAngle = towerstartAngle + i * angleStep;
      const tower = new Tower(
        TOWER_CIRCLE_COLOR,
        TOWER_RING_COLOR,
        TOWER_PILLAR_COLOR,
        TOWER_CIRCLE_RADIUS,
      );
      const explosion = new PillarExplosion(
        arena.getFieldRadius(),
        TOWER_EXPLOSION_COLOR1,
        TOWER_EXPLOSION_COLOR2,
        TOWER_EXPLOSION_COLOR3,
      );
      this.towers.push({
        tower,
        position: new THREE.Vector3(
          Math.sin(towerPositionAngle) * TOWER_DISTANCE,
          0,
          Math.cos(towerPositionAngle) * TOWER_DISTANCE,
        ),
        explosion,
      });
    }
  }

  getTetherTargets(): { character: Character; wolfHeadX: number; wolfHeadZ: number }[] {
    const targets: { character: Character; wolfHeadX: number; wolfHeadZ: number }[] = [];
    for (const { tetherTarget, octahedron } of this.wolfHeads) {
      if (!tetherTarget) continue;
      targets.push({
        character: tetherTarget,
        wolfHeadX: octahedron.getPosition().x,
        wolfHeadZ: octahedron.getPosition().z,
      });
    }
    return targets;
  }

  getTowerPositions(): { x: number; z: number }[] {
    return this.towers.map(tower => ({
      x: tower.position.x,
      z: tower.position.z,
    }));
  }

  isTowerDiagonal(): boolean {
    return this.wolfStartAngle === 0;
  }

  showUp(): void {
    if (this.destroyed) return;
    for (const wolfHead of this.wolfHeads) {
      wolfHead.octahedron.attach(this.scene);
      wolfHead.octahedron.setPosition(wolfHead.position);
      wolfHead.octahedron.rotateTo(wolfHead.angle);
      wolfHead.head.showUp();
    }
    for (const tower of this.towers) {
      tower.tower.attach(this.scene);
      tower.tower.setPosition(tower.position);
    }
  }

  fire(): void {
    if (this.destroyed) return;
    for (const { head, tether, aoe } of this.wolfHeads) {
      tether.detach();
      head.fire();
      aoe.attach(this.scene);
    }
  }

  private handleBurst(): void {
    if (this.destroyed || this.burst) return;
    this.burst = true;
    for (const [index, { tower, position, explosion }] of this.towers.entries()) {
      const stepped = this.characters.filter(
        c => tower.isInArea(c.getPosition()) && !c.getIsDown(),
      );
      for (const c of stepped) {
        c.takeDamage(TOWER_STEP_DAMAGE_AMOUNT);
      }
      this.onTowerResolved?.(index, stepped, { x: position.x, z: position.z });
      if (!stepped.length) {
        explosion.setPosition(position);
        explosion.attach(this.scene);
        for (const c of this.characters) {
          c.takeDamage(TOWER_BURST_DAMAGE_AMOUNT);
        }
        playSfx('windBurst', tower.object);
      }
      tower.detach();
    }
    for (const { aoe, tether, tetherTarget } of this.wolfHeads) {
      const targetsHit = this.characters.filter(
        c => aoe.isInArea(c.getPosition()) && !c.getIsDown(),
      );
      for (const c of targetsHit) {
        c.takeDamage(tether.isEnhanced() ? ENHANCED_PIZZA_DAMAGE_AMOUNT : PIZZA_DAMAGE_AMOUNT);
      }
      this.onPizzaBurst?.(tetherTarget, targetsHit, tether.isEnhanced());
      playSfx('windAttack');
    }
  }

  private updateTethering(): void {
    for (const { tetherTarget, head } of this.wolfHeads) {
      if (!tetherTarget) continue;
      head.rotateTo(
        Math.atan2(
          tetherTarget.getTetherPosition().x - head.getTetherPosition().x,
          tetherTarget.getTetherPosition().z - head.getTetherPosition().z,
        ),
      );
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const wolfHead of this.wolfHeads) {
      wolfHead.octahedron.detach();
      wolfHead.head.destroy();
      wolfHead.tether.destroy();
    }
    for (const tower of this.towers) {
      tower.tower.destroy();
      tower.explosion.destroy();
    }
    if (this.cleanupLogicUpdate) {
      logicTicker.remove(this.cleanupLogicUpdate);
      this.cleanupLogicUpdate = null;
    }
  }
}
