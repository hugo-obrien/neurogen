import Phaser from 'phaser';
import { TEXTURES } from '../art/textures';
import { getContent } from '../content';
import { KNIGHT, type CharacterId } from '../constants';
import { normalize } from '../systems/combat';
import { characterStats, type CharacterStats } from '../systems/characters';
import { HealthBar } from '../ui/HealthBar';

/**
 * The player character: a hero whose physics body covers only the feet.
 * `x, y` is the ground point under his feet, so render depth equals `y`.
 */
export class Knight extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly character: CharacterId;
  readonly stats: CharacterStats;
  hp: number;
  invulnerableUntil = 0;

  private readonly moveSpeed: number;
  private readonly shadowSprite: Phaser.GameObjects.Image;
  private readonly hpBar: HealthBar;

  constructor(scene: Phaser.Scene, x: number, y: number, character: CharacterId) {
    super(scene, x, y, TEXTURES[character]);

    const content = getContent();
    this.character = character;
    this.stats = characterStats(character, content);
    this.moveSpeed = content.balance.hero.speed;
    this.hp = this.stats.maxHp;

    this.setOrigin(0.5, KNIGHT.originY);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.body.setSize(KNIGHT.bodyWidth, KNIGHT.bodyHeight);
    this.body.setOffset(KNIGHT.bodyOffsetX, KNIGHT.bodyOffsetY);
    this.setCollideWorldBounds(true);
    // Rats bump into the knight and bite him instead of shoving him across the room.
    this.body.pushable = false;

    this.shadowSprite = scene.add.image(x, y, TEXTURES.shadow).setAlpha(0.35);
    this.hpBar = new HealthBar(scene, x, y - KNIGHT.hpBarOffsetY, {
      width: KNIGHT.hpBarWidth,
      height: KNIGHT.hpBarHeight,
    }).setValue(this.hp, this.stats.maxHp);
    this.syncVisuals();
  }

  get maxHp(): number {
    return this.stats.maxHp;
  }

  /** Sets velocity from raw input axes; diagonal movement is normalised. */
  move(inputX: number, inputY: number): void {
    const direction = normalize(inputX, inputY);
    this.setVelocity(direction.x * this.moveSpeed, direction.y * this.moveSpeed);
  }

  /** Applies damage (clamped at zero) and refreshes the health bar. */
  takeDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
    this.hpBar.setValue(this.hp, this.maxHp);
  }

  /** Updates pseudo-depth (y-sorting), the ground shadow and the floating health bar. */
  syncVisuals(): void {
    this.setDepth(this.y);
    this.shadowSprite.setPosition(this.x, this.y + 1).setDepth(this.y - 1);
    this.hpBar.setPosition(this.x, this.y - KNIGHT.hpBarOffsetY);
  }

  override destroy(fromScene?: boolean): void {
    if (this.shadowSprite.scene) this.shadowSprite.destroy();
    if (this.hpBar.scene) this.hpBar.destroy();
    super.destroy(fromScene);
  }
}
