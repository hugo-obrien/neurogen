import Phaser from 'phaser';
import { TEXTURES } from '../art/placeholders';
import { KNIGHT } from '../constants';
import { normalize } from '../systems/combat';

/**
 * The player character: a knight whose physics body covers only his feet.
 * `x, y` is the ground point under his feet, so render depth equals `y`.
 */
export class Knight extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  hp: number = KNIGHT.maxHp;
  invulnerableUntil = 0;

  private readonly shadowSprite: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, TEXTURES.knight);

    this.setOrigin(0.5, KNIGHT.originY);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.body.setSize(KNIGHT.bodyWidth, KNIGHT.bodyHeight);
    this.body.setOffset(KNIGHT.bodyOffsetX, KNIGHT.bodyOffsetY);
    this.setCollideWorldBounds(true);

    this.shadowSprite = scene.add.image(x, y, TEXTURES.shadow).setAlpha(0.35);
    this.syncVisuals();
  }

  /** Sets velocity from raw input axes; diagonal movement is normalised. */
  move(inputX: number, inputY: number): void {
    const direction = normalize(inputX, inputY);
    this.setVelocity(direction.x * KNIGHT.speed, direction.y * KNIGHT.speed);
  }

  /** Updates pseudo-depth (y-sorting) and the ground shadow. */
  syncVisuals(): void {
    this.setDepth(this.y);
    this.shadowSprite.setPosition(this.x, this.y + 1).setDepth(this.y - 1);
  }

  override destroy(fromScene?: boolean): void {
    if (this.shadowSprite.scene) this.shadowSprite.destroy();
    super.destroy(fromScene);
  }
}
