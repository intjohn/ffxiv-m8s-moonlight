import { Character } from '@/character/character';
import { Arena } from '@/scene/arena';
import * as THREE from 'three';
import { KnockbackTelegraph } from '@/effects/knockbackTelegraph/knockbackTelegraph';
import { eventTimer } from '@/events/eventTimer';
import { FIELD_RADIUS, DANGER_ZONE_RADIUS, GROUND_MARK_HEIGHT } from '@/constants';
import { PillarExplosion } from '@/effects/pillarExplosion/pillarExplosion';
import { playSfx } from '@/audio/audioManager';

const TELEGRAPH_RADIUS = FIELD_RADIUS * 1.5;
export const KNOCKBACK_RADIUS = DANGER_ZONE_RADIUS * 0.72;
const KNOCKBACK_SPEED = 25;

const EXPLOSION_RADIUS = FIELD_RADIUS * 1.25;
const WIND_COLOR_1 = 0xe0fccc;
const WIND_COLOR_2 = 0xfcffee;
const WIND_COLOR_3 = 0xaaecdd;

export interface KnockBackFromBossProps {
  characters: Character[];
  arena: Arena;
  scene: THREE.Scene;
}

export class KnockBackFromBoss {
  private characters: Character[];
  private arena: Arena;
  private scene: THREE.Scene;
  private knockbackTelegraph: KnockbackTelegraph;
  private clearTimer: (() => void) | null = null;
  private telegraphing = false;
  private pillarExplosion: PillarExplosion;
  private destroyed = false;
  private clearSfxTimer: (() => void) | null = null;

  constructor(props: KnockBackFromBossProps) {
    const { characters, arena, scene } = props;
    this.characters = characters;
    this.arena = arena;
    this.scene = scene;
    this.knockbackTelegraph = new KnockbackTelegraph(TELEGRAPH_RADIUS);
    this.pillarExplosion = new PillarExplosion(
      EXPLOSION_RADIUS,
      WIND_COLOR_1,
      WIND_COLOR_2,
      WIND_COLOR_3,
    );
  }

  start(countdown?: number) {
    if (this.telegraphing || this.destroyed) return;
    this.telegraphing = true;
    this.knockbackTelegraph.detach();
    this.knockbackTelegraph.attach(this.scene, this.getBossPosition());
    if (countdown) {
      if (this.clearTimer) this.clearTimer();
      const timeoutId = eventTimer.setTimeout(() => this.fire(), countdown);
      this.clearTimer = () => eventTimer.clearTimeout(timeoutId);
    }
    this.playContiWarning();
  }

  cancel() {
    if (this.clearTimer) {
      this.clearTimer();
      this.clearTimer = null;
    }
    this.stopContiWarning();
    this.telegraphing = false;
    this.knockbackTelegraph.detach();
  }

  fire() {
    if (!this.telegraphing || this.destroyed) return;
    this.telegraphing = false;
    this.knockbackTelegraph.detach();
    this.stopContiWarning();

    this.characters.forEach(c =>
      c.knockBack(this.getBossPosition(), KNOCKBACK_RADIUS, KNOCKBACK_SPEED),
    );
    this.pillarExplosion.attach(this.scene);
    const bossPosition = this.getBossPosition();
    this.pillarExplosion.setPosition(
      new THREE.Vector3(bossPosition.x, GROUND_MARK_HEIGHT, bossPosition.z),
    );
    playSfx('windBurst');
  }

  setCharacters(characters: Character[]) {
    this.characters = characters;
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopContiWarning();
    if (this.clearTimer) {
      this.clearTimer();
      this.clearTimer = null;
    }
    this.knockbackTelegraph.destroy();
    this.pillarExplosion.destroy();
  }

  private getBossPosition(): THREE.Vector3 {
    const bossPosition = new THREE.Vector3();
    this.arena.getCenterBoss().getWorldPosition(bossPosition);
    return bossPosition;
  }

  private playContiWarning() {
    playSfx('contiWarning');
    const timeoutId = eventTimer.setTimeout(() => this.playContiWarning(), 1);
    this.clearSfxTimer = () => eventTimer.clearTimeout(timeoutId);
  }

  private stopContiWarning() {
    if (this.clearSfxTimer) {
      this.clearSfxTimer();
      this.clearSfxTimer = null;
    }
  }
}
