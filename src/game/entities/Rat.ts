import Phaser from 'phaser';
import { TEXTURES } from '../art/textures';
import { getContent, type RatBalance } from '../content';
import { RAT } from '../constants';
import { directionTo } from '../systems/combat';
import { HealthBar } from '../ui/HealthBar';

/**
 * Basement pest: walks straight at the knight and bites on contact.
 * Dies after enough sword hits, notifying the scene through `onDeath`.
 */
export class Rat extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  hp: number;
  alive = true;

  private readonly tuning: RatBalance;
  private stunnedUntil = 0;
  private readonly shadowSprite: Phaser.GameObjects.Image;
  private readonly hpBar: HealthBar;
  private readonly onDeath: (rat: Rat) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, onDeath: (rat: Rat) => void) {
    super(scene, x, y, TEXTURES.rat);

    this.tuning = getContent().balance.rat;
    this.hp = this.tuning.maxHp;
    this.onDeath = onDeath;
    this.setOrigin(0.5, RAT.originY);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.body.setSize(RAT.bodyWidth, RAT.bodyHeight);
    this.body.setOffset(RAT.bodyOffsetX, RAT.bodyOffsetY);
    this.setCollideWorldBounds(true);

    this.shadowSprite = scene.add.image(x, y, TEXTURES.shadow).setAlpha(0.35).setScale(0.8);
    this.hpBar = new HealthBar(scene, x, y - RAT.hpBarOffsetY, {
      width: RAT.hpBarWidth,
      height: RAT.hpBarHeight,
    }).setValue(this.hp, this.tuning.maxHp);
    this.syncVisuals();
  }

  /** Chases the target unless dead or briefly stunned by a hit. */
  think(targetX: number, targetY: number, now: number): void {
    if (!this.alive || now < this.stunnedUntil) return;

    const direction = directionTo({ x: this.x, y: this.y }, { x: targetX, y: targetY });
    this.setVelocity(direction.x * this.tuning.speed, direction.y * this.tuning.speed);
    if (Math.abs(direction.x) > 0.1) this.setFlipX(direction.x < 0);
  }

  /**
   * Applies damage and knockback. Returns true when the hit connected
   * (so the caller can count it for hit feedback).
   */
  takeHit(damage: number, attackerX: number, attackerY: number, now: number): boolean {
    if (!this.alive) return false;

    this.hp -= damage;
    this.hpBar.setValue(this.hp, this.tuning.maxHp);
    this.stunnedUntil = now + this.tuning.hitStunMs;

    const push = directionTo({ x: attackerX, y: attackerY }, { x: this.x, y: this.y });
    this.setVelocity(push.x * this.tuning.knockback, push.y * this.tuning.knockback);

    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (this.active) this.clearTint();
    });

    if (this.hp <= 0) this.die();
    return true;
  }

  syncVisuals(): void {
    this.setDepth(this.y);
    this.shadowSprite.setPosition(this.x, this.y + 1).setDepth(this.y - 1);
    this.hpBar.setPosition(this.x, this.y - RAT.hpBarOffsetY);
  }

  private die(): void {
    this.alive = false;
    this.body.enable = false;
    this.shadowSprite.destroy();
    this.onDeath(this);

    this.scene.tweens.add({
      targets: this.hpBar,
      alpha: 0,
      duration: 120,
      onComplete: () => this.hpBar.destroy(),
    });

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 1.4,
      scaleY: 0.3,
      duration: 160,
      ease: 'Cubic.easeIn',
      onComplete: () => this.destroy(),
    });
  }

  override destroy(fromScene?: boolean): void {
    if (this.shadowSprite.scene) this.shadowSprite.destroy();
    if (this.hpBar.scene) this.hpBar.destroy();
    super.destroy(fromScene);
  }
}
