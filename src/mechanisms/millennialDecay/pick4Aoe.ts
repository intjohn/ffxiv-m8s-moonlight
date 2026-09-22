import { playSfx } from '@/audio/audioManager';
import type { Character } from '@/character/character';
import { CircleMark } from '@/effects/circleMark/circleMark';
import { PillarExplosion } from '@/effects/pillarExplosion/pillarExplosion';
import * as THREE from 'three';

export const AOE_RADIUS = 6.4;

const DAMAGE_AMOUNT = 7000;
const MARK_COUNT = 4;

const MARK_COLOR = 0xfcac56;
const EXPLOSION_CORE = 0xe0fccc;
const EXPLOSION_SMALL_WAVE = 0xfcffee;
const EXPLOSION_LARGE_WAVE = 0xaaecdd;

export interface Pick4AoeOptions {
  onDamage?: (source: Character, targets: Character[]) => void;
}

export class Pick4Aoe {
  private readonly marks: CircleMark[];
  private readonly explosions: PillarExplosion[];
  private assignedTargets: Character[] = [];
  private destroyed = false;
  private onDamage: ((source: Character, targets: Character[]) => void) | null = null;

  constructor(
    private readonly characters: Character[],
    private readonly scene: THREE.Scene,
    options: Pick4AoeOptions = {},
  ) {
    this.marks = Array.from(
      { length: MARK_COUNT },
      () => new CircleMark(AOE_RADIUS, MARK_COLOR, { hasFlowMark: true }),
    );
    this.explosions = Array.from(
      { length: MARK_COUNT },
      () =>
        new PillarExplosion(AOE_RADIUS, EXPLOSION_CORE, EXPLOSION_SMALL_WAVE, EXPLOSION_LARGE_WAVE),
    );
    this.onDamage = options.onDamage ?? null;
  }

  public assignTo(targets: Character[]) {
    if (this.destroyed) return;
    for (const mark of this.marks) {
      mark.detach();
    }
    this.assignedTargets = targets.slice(0, MARK_COUNT);
    for (let i = 0; i < this.assignedTargets.length; i++) {
      this.marks[i].attach(this.assignedTargets[i]);
    }
  }

  public trigger() {
    if (this.destroyed) return;
    for (let i = 0; i < this.assignedTargets.length; i++) {
      const target = this.assignedTargets[i];
      this.marks[i].detach();
      const position = target.getPosition();
      this.explosions[i].setPosition(position);
      this.explosions[i].attach(this.scene);
      const targetsHit = this.characters.filter(
        c => c.getPosition().distanceTo(position) <= AOE_RADIUS && !c.getIsDown(),
      );
      for (const c of targetsHit) {
        c.takeDamage(DAMAGE_AMOUNT);
      }
      playSfx('windBurst', target.getGroup());
      this.onDamage?.(target, targetsHit);
    }
    this.assignedTargets = [];
  }

  public destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.assignedTargets = [];
    for (const mark of this.marks) {
      mark.destroy();
    }
    for (const explosion of this.explosions) {
      explosion.destroy();
    }
  }
}
