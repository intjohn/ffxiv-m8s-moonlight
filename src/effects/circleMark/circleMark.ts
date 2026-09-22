import * as THREE from 'three';
import { cameraContext } from '@/camera/cameraContext';
import { canvasTicker, type TickerData } from '@/ticker/ticker';
import type { EffectCarrier } from '@/types/effectCarrier';

const GROUND_CIRCLE_SEGMENTS = 32;
const GROUND_CIRCLE_THICKNESS = 0.5;

const GROUND_CIRCLE_OPACITY_BASIS = 0.35;
const GROUND_CIRCLE_OPACITY_AMPLITUDE = 0.25;
const FLOW_MARK_OPACITY = 0.85;

const BLINK_RATE = 2 * Math.PI; // 1 pulse per second

export interface CircleMarkOptions {
  hasFlowMark?: boolean;
}

export class CircleMark {
  private readonly circle: THREE.Mesh;
  private readonly circleGeometry: THREE.RingGeometry;
  private readonly circleMaterial: THREE.MeshBasicMaterial;
  private readonly diamond: THREE.Mesh | null;
  private readonly diamondGeometry: THREE.ShapeGeometry | null;
  private readonly diamondMaterial: THREE.MeshBasicMaterial | null;
  private cleanupAnimation: (() => void) | null = null;
  private target: EffectCarrier | null = null;
  private destroyed = false;

  constructor(radius: number, color: number, options: CircleMarkOptions = {}) {
    this.circleGeometry = new THREE.RingGeometry(
      radius - GROUND_CIRCLE_THICKNESS,
      radius,
      GROUND_CIRCLE_SEGMENTS,
    );
    this.circleMaterial = new THREE.MeshBasicMaterial({
      color,
      opacity: GROUND_CIRCLE_OPACITY_BASIS + GROUND_CIRCLE_OPACITY_AMPLITUDE,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.circle = new THREE.Mesh(this.circleGeometry, this.circleMaterial);
    this.circle.rotation.x = -Math.PI / 2; // turn the front side up

    if (options.hasFlowMark) {
      const diamond = new THREE.Shape();
      diamond.moveTo(0.5, 0);
      diamond.lineTo(0, 0.75);
      diamond.lineTo(-0.5, 0);
      diamond.lineTo(0, -0.75);
      diamond.closePath();
      this.diamondGeometry = new THREE.ShapeGeometry(diamond);
      this.diamondMaterial = new THREE.MeshBasicMaterial({
        color,
        opacity: FLOW_MARK_OPACITY,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.diamond = new THREE.Mesh(this.diamondGeometry, this.diamondMaterial);
    } else {
      this.diamond = null;
      this.diamondGeometry = null;
      this.diamondMaterial = null;
    }
  }

  attach(target: EffectCarrier): void {
    if (this.destroyed) return;
    if (this.target !== target) {
      this.detach();
      target.addGroundEffect(this.circle);
      if (this.diamond) {
        target.addHeadEffect(this.diamond);
      }
      this.target = target;
    }
    if (!this.cleanupAnimation) {
      this.cleanupAnimation = canvasTicker.add(data => this.animation(data));
    }
  }

  detach(): void {
    if (this.target) {
      this.target.removeGroundEffect(this.circle);
      if (this.diamond) {
        this.target.removeHeadEffect(this.diamond);
      }
      this.target = null;
    }
    if (this.cleanupAnimation) {
      this.cleanupAnimation();
      this.cleanupAnimation = null;
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.detach();
    this.circleGeometry.dispose();
    this.circleMaterial.dispose();
    this.diamondGeometry?.dispose();
    this.diamondMaterial?.dispose();
  }

  private animation(tickerData: TickerData): void {
    this.circleMaterial.opacity =
      GROUND_CIRCLE_OPACITY_BASIS +
      Math.cos(tickerData.elapsed * BLINK_RATE) * GROUND_CIRCLE_OPACITY_AMPLITUDE;
    if (this.diamond) {
      this.diamond.rotation.y = cameraContext.horizontalAngle;
    }
  }
}
