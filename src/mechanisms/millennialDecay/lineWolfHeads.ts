import * as THREE from 'three';
import { ShuttleOctahedron } from '@/effects/shuttleOctahedron/shuttleOctahedron';
import { RectAoe } from '@/effects/rectAoe/rectAoe';
import { Arena, ARENA_RADIUS } from '@/scene/arena';
import { Character } from '@/character/character';
import { eventTimer } from '@/events/eventTimer';
import { WolfHead } from './wolfHead';
import { MillennialDecayOptions } from '@/mechanisms/timelineOptions';
import { playSfx } from '@/audio/audioManager';

export const ATTACK_INTERVAL = 1.8;
export const TELEGRAPH_DURATION = 1;
export const TELEGRAPH_HIDE_DURATION = 0.3;
export const AOE_WIDTH = ARENA_RADIUS * 0.5;

const HEAD_FADE_OUT_DELAY = 0.8;

const WOLF_HEADS_COUNT = 5;
const WOLF_HEAD_COLOR = 0xbcf5aa;
const WOLF_HEAD_SIZE = 3;
const WOLF_HEAD_ALTITUDE = 2;
const AOE_TELEGRAPH_COLOR = 0xfcac56;
const AOE_BURST_COLOR = 0xdeffaa;

const DAMAGE_AMOUNT = 8000;

export interface LineWolfHeadsProps {
  characters: Character[];
  arena: Arena;
  scene: THREE.Scene;
  onLineAoeResolved?: (index: number, targets: Character[]) => void;
  forceDirection?: MillennialDecayOptions['lineWolfDirection'];
  forceStartPosition?: MillennialDecayOptions['lineWolfStartPosition'];
}

type WolfHeadData = {
  octahedron: ShuttleOctahedron;
  aoe: RectAoe;
  head: WolfHead;
  position: THREE.Vector3;
  angle: number;
};

export class LineWolfHeads {
  private readonly characters: Character[];
  private readonly scene: THREE.Scene;

  private startAngle: number;
  private stepAngle: number;
  private wolfHeadsRadius: number;
  private aoeLength: number;
  private aoeWidth: number;

  private clearSpawnTimer: (() => void) | null = null;
  private clearFireTimer: (() => void) | null = null;
  private spawned = false;
  private fired = false;
  private destroyed = false;

  private wolfHeads: WolfHeadData[] = [];

  constructor(props: LineWolfHeadsProps) {
    const { characters, arena, scene, forceDirection, forceStartPosition } = props;
    this.characters = characters;
    this.scene = scene;

    const startFromNorth = forceStartPosition
      ? forceStartPosition === 'north'
      : Math.random() < 0.5;
    this.startAngle = startFromNorth ? Math.PI : 0;

    const rotateClockwise = forceDirection ? forceDirection === 'clockwise' : Math.random() < 0.5;
    this.stepAngle = rotateClockwise ? -Math.PI / WOLF_HEADS_COUNT : Math.PI / WOLF_HEADS_COUNT;

    this.wolfHeadsRadius = arena.getFieldRadius() * 0.95;
    this.aoeLength = arena.getFieldRadius() * 2.5;
    this.aoeWidth = AOE_WIDTH;

    for (let i = 0; i < WOLF_HEADS_COUNT; i++) {
      const head = new ShuttleOctahedron(WOLF_HEAD_COLOR, WOLF_HEAD_SIZE);
      const aoe = new RectAoe(this.aoeLength, this.aoeWidth, AOE_TELEGRAPH_COLOR, AOE_BURST_COLOR);
      const positionAngle = this.startAngle + i * this.stepAngle;
      const position = new THREE.Vector3(
        Math.sin(positionAngle) * this.wolfHeadsRadius,
        WOLF_HEAD_ALTITUDE,
        Math.cos(positionAngle) * this.wolfHeadsRadius,
      );
      const angle = positionAngle + Math.PI;
      const targetsHit: Character[] = [];
      this.wolfHeads.push({
        octahedron: head,
        aoe,
        head: new WolfHead({
          head,
          aoe,
          telegraphDuration: TELEGRAPH_DURATION,
          burstDelay: TELEGRAPH_HIDE_DURATION,
          fadeOutDelay: HEAD_FADE_OUT_DELAY,
          onTelegraphEnd: () => {
            targetsHit.push(
              ...this.characters.filter(c => aoe.isInArea(c.getPosition()) && !c.getIsDown()),
            );
            props.onLineAoeResolved?.(i, targetsHit);
          },
          onBurst: () => {
            targetsHit.forEach(c => c.takeDamage(DAMAGE_AMOUNT));
            playSfx('windAttack');
          },
        }),
        position,
        angle,
      });
    }
  }

  isClockwise(): boolean {
    return this.stepAngle < 0;
  }

  spawn() {
    if (this.spawned || this.destroyed) return;
    this.spawned = true;
    if (this.clearSpawnTimer) this.clearSpawnTimer();
    this.spawnWolfHead(0);
  }

  fire() {
    if (this.fired || this.destroyed) return;
    this.fired = true;
    if (this.clearFireTimer) this.clearFireTimer();
    this.fireWolfHead(0);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.clearSpawnTimer) this.clearSpawnTimer();
    this.clearSpawnTimer = null;
    if (this.clearFireTimer) this.clearFireTimer();
    this.clearFireTimer = null;
    this.wolfHeads.forEach(wolfHead => {
      wolfHead.octahedron.destroy();
      wolfHead.aoe.destroy();
      wolfHead.head.destroy();
    });
    this.wolfHeads.length = 0;
  }

  reset() {
    if (this.destroyed) return;
    this.spawned = false;
    this.fired = false;
    if (this.clearFireTimer) this.clearFireTimer();
    this.clearFireTimer = null;
    if (this.clearSpawnTimer) this.clearSpawnTimer();
    this.clearSpawnTimer = null;
  }

  private spawnWolfHead(index: number) {
    if (this.destroyed) return;
    const wolfHead = this.wolfHeads[index];
    if (!wolfHead) return;
    wolfHead.octahedron.setPosition(wolfHead.position);
    wolfHead.octahedron.rotateTo(wolfHead.angle);
    wolfHead.octahedron.attach(this.scene);
    wolfHead.head.showUp();
    index += 1;
    if (index < WOLF_HEADS_COUNT) {
      const timeoutId = eventTimer.setTimeout(() => this.spawnWolfHead(index), ATTACK_INTERVAL);
      this.clearSpawnTimer = () => eventTimer.clearTimeout(timeoutId);
    } else {
      this.clearSpawnTimer = null;
    }
  }

  private fireWolfHead(index: number) {
    if (this.destroyed) return;
    const wolfHead = this.wolfHeads[index];
    if (!wolfHead) return;
    wolfHead.aoe.attach(this.scene);
    wolfHead.head.fire();
    index += 1;
    if (index < WOLF_HEADS_COUNT) {
      const timeoutId = eventTimer.setTimeout(() => this.fireWolfHead(index), ATTACK_INTERVAL);
      this.clearFireTimer = () => eventTimer.clearTimeout(timeoutId);
    } else {
      this.clearFireTimer = null;
    }
  }
}
