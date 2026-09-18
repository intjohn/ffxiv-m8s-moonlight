import { ShuttleOctahedron, FIRE_DELAY } from '@/effects/shuttleOctahedron/shuttleOctahedron';
import { TelegraphingBurst } from '@/types/telegraphingBurst';
import { eventTimer } from '@/events/eventTimer';
import { TetherTarget } from '@/types/tetherTarget';
import * as THREE from 'three';

const DEFAULT_TELEGRAPH_DURATION = 0;
const DEFAULT_BURST_DELAY = 0;
const DEFAULT_FADE_OUT_DELAY = 1;

export interface WolfHeadProps {
  head: ShuttleOctahedron;
  aoe: TelegraphingBurst;
  telegraphDuration?: number;
  burstDelay?: number;
  fadeOutDelay?: number;
  onShownUp?: () => void;
  onTelegraphEnd?: () => void;
  onBurst?: () => void;
}

export class WolfHead implements TetherTarget {
  private head: ShuttleOctahedron;
  private aoe: TelegraphingBurst;
  private telegraphDuration: number;
  private openMouthDelay: number;
  private burstDelay: number;
  private fadeOutDelay: number;
  private onShownUp?: () => void;
  private onTelegraphEnd?: () => void;
  private onBurst?: () => void;
  private clearOpenMouthTimer: (() => void) | null = null;
  private clearPlayingTimer: (() => void) | null = null;
  private destroyed = false;

  constructor(props: WolfHeadProps) {
    this.head = props.head;
    this.aoe = props.aoe;
    this.telegraphDuration = props.telegraphDuration ?? DEFAULT_TELEGRAPH_DURATION;
    this.burstDelay = Math.max(props.burstDelay ?? DEFAULT_BURST_DELAY, FIRE_DELAY);
    this.openMouthDelay = Math.max(this.telegraphDuration + this.burstDelay - FIRE_DELAY, 0);
    this.fadeOutDelay = props.fadeOutDelay ?? DEFAULT_FADE_OUT_DELAY;
    this.onShownUp = props.onShownUp;
    this.onTelegraphEnd = props.onTelegraphEnd;
    this.onBurst = props.onBurst;
    this.aoe.hide();
  }

  showUp(): void {
    if (this.destroyed) return;
    if (this.onShownUp) {
      this.head.fadeIn(() => this.onShownUp?.());
    } else {
      this.head.fadeIn();
    }
  }

  fire(): void {
    if (this.destroyed || this.clearPlayingTimer) return;
    this.aoe.setPosition(this.head.getPosition());
    this.aoe.rotateTo(this.head.getRotation());
    this.runTelegraph();
    const timeoutId = eventTimer.setTimeout(() => this.runOpenMouth(), this.openMouthDelay);
    this.clearOpenMouthTimer = () => eventTimer.clearTimeout(timeoutId);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.clearPlayingTimer?.();
    this.clearPlayingTimer = null;
    this.clearOpenMouthTimer?.();
    this.clearOpenMouthTimer = null;
  }

  rotateTo(yaw: number): void {
    this.head.rotateTo(yaw);
  }

  getTetherPosition(): THREE.Vector3 {
    return this.head.getPosition();
  }

  private runTelegraph(): void {
    if (this.telegraphDuration <= 0) {
      this.runBurstDelay();
    } else {
      this.aoe.show();
      const timeoutId = eventTimer.setTimeout(() => this.runBurstDelay(), this.telegraphDuration);
      this.clearPlayingTimer = () => eventTimer.clearTimeout(timeoutId);
    }
  }

  private runOpenMouth(): void {
    if (this.destroyed) return;
    this.head.fire();
  }

  private runBurstDelay(): void {
    if (this.destroyed) return;
    this.onTelegraphEnd?.();
    if (this.burstDelay <= 0) {
      this.runBurst();
    } else {
      this.aoe.hide();
      const timeoutId = eventTimer.setTimeout(() => this.runBurst(), this.burstDelay);
      this.clearPlayingTimer = () => eventTimer.clearTimeout(timeoutId);
    }
  }

  private runBurst(): void {
    if (this.destroyed) return;
    this.aoe.burst();
    this.onBurst?.();
    if (this.fadeOutDelay <= 0) {
      this.head.fadeOut();
      this.clearPlayingTimer = null;
    } else {
      const timeoutId = eventTimer.setTimeout(() => {
        this.head.fadeOut();
        this.clearPlayingTimer = null;
      }, this.fadeOutDelay);
      this.clearPlayingTimer = () => eventTimer.clearTimeout(timeoutId);
    }
  }
}
