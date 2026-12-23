import Phaser from 'phaser';
import { DEPTHS } from '../constants';
import { HEALTH_COLORS, healthBarColor, healthRatio } from '../systems/health';

export interface HealthBarOptions {
  /** Inner bar width in pixels (the track adds a 2 px border on each side). */
  width: number;
  /** Inner bar height in pixels. */
  height: number;
}

const BORDER = 2;
const OUTLINE = 1;

/**
 * World-space health bar drawn above an actor. It lives on the `hpBar` depth
 * band, so it stays readable above walls and sprites but below the HUD and
 * end-of-run overlays. The fill shrinks from right to left as health drops.
 */
export class HealthBar extends Phaser.GameObjects.Container {
  private readonly fill: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, x: number, y: number, options: HealthBarOptions) {
    const { width, height } = options;
    const outerWidth = width + BORDER * 2;
    const outerHeight = height + BORDER * 2;

    const outline = scene.add
      .rectangle(0, 0, outerWidth + OUTLINE * 2, outerHeight + OUTLINE * 2, 0x0b0e14, 0.9)
      .setOrigin(0.5);
    const track = scene.add.rectangle(0, 0, outerWidth, outerHeight, 0x1c2330, 1).setOrigin(0.5);
    const fill = scene.add
      .rectangle(-width / 2, 0, width, height, HEALTH_COLORS.high, 1)
      .setOrigin(0, 0.5);

    super(scene, x, y, [outline, track, fill]);

    this.fill = fill;
    this.setDepth(DEPTHS.hpBar);
    scene.add.existing(this);
  }

  /** Updates fill width and color from current/max health. */
  setValue(current: number, max: number): this {
    const ratio = healthRatio(current, max);
    this.fill.setScale(ratio, 1);
    this.fill.setFillStyle(healthBarColor(ratio), 1);
    return this;
  }
}
