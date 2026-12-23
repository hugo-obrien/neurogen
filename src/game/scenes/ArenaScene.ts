import Phaser from 'phaser';
import { createPlaceholderTextures, TEXTURES } from '../art/placeholders';
import {
  COLORS,
  DEPTHS,
  KNIGHT,
  PIXEL_SCALE,
  ROOM,
  SLIME,
  STARTER_KNIGHT_SPAWN,
  STARTER_SLIME_SPAWNS,
  TILE,
  VIEW,
} from '../constants';
import { Knight } from '../entities/Knight';
import { Slime } from '../entities/Slime';
import { directionTo, isInMeleeArc } from '../systems/combat';
import { UI } from '../ui/strings';

interface ControlKeys {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  restart: Phaser.Input.Keyboard.Key;
}

/**
 * The slash texture is 48 logical px wide with the arc center at (4, 24),
 * i.e. 20 logical px left of the texture center. When rotated, the sprite
 * center must sit this far in front of the arc center.
 */
const SLASH_TEXTURE_OFFSET = 20 * PIXEL_SCALE;
/** The swing happens at chest height instead of at the feet. */
const SLASH_CHEST_OFFSET = 12;

/**
 * Starter test arena ("training yard"): one room, a knight and three slimes.
 * It validates movement, aiming, melee combat, damage and restart loop.
 * Multiple rooms / waves are the next milestone — see docs/roadmap.md.
 */
export class ArenaScene extends Phaser.Scene {
  private knight!: Knight;
  private slimes: Slime[] = [];
  private keys!: ControlKeys;
  private hpText!: Phaser.GameObjects.Text;
  private remainingText!: Phaser.GameObjects.Text;

  private readonly facing = new Phaser.Math.Vector2(0, 1);
  private pointerActive = false;
  private nextAttackAt = 0;
  private isOver = false;
  private remaining = 0;

  constructor() {
    super('Arena');
  }

  create(): void {
    // Scene instances are reused across restarts: resume physics and reset state.
    this.physics.resume();
    this.input.setDefaultCursor('crosshair');

    this.slimes = [];
    this.facing.set(0, 1);
    this.pointerActive = false;
    this.nextAttackAt = 0;
    this.isOver = false;

    createPlaceholderTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.buildRoom();
    this.setupInput();
    this.spawnActors();
    this.createHud();

    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
  }

  update(): void {
    if (!this.keys) return;

    if (Phaser.Input.Keyboard.JustDown(this.keys.restart)) {
      this.scene.restart();
      return;
    }

    if (this.isOver) return;

    const now = this.time.now;
    const pointer = this.input.activePointer;

    if (this.pointerActive) this.updateFacing(pointer.x, pointer.y);

    const inputX = (this.keys.right.isDown ? 1 : 0) - (this.keys.left.isDown ? 1 : 0);
    const inputY = (this.keys.down.isDown ? 1 : 0) - (this.keys.up.isDown ? 1 : 0);
    this.knight.move(inputX, inputY);

    for (const slime of this.slimes) {
      if (slime.alive) slime.think(this.knight.x, this.knight.y, now);
    }

    this.knight.syncVisuals();
    for (const slime of this.slimes) {
      if (slime.alive) slime.syncVisuals();
    }
  }

  // ---------------------------------------------------------------------------
  // Room
  // ---------------------------------------------------------------------------

  private buildRoom(): void {
    const { cols, rows, originX, originY } = ROOM;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const isBorder = row === 0 || col === 0 || row === rows - 1 || col === cols - 1;
        const cellX = originX + col * TILE;
        const cellY = originY + row * TILE;

        if (isBorder) {
          // Walls are 3/4-view blocks: drawn taller than a cell and anchored
          // by their base, so lower rows overlap sprites standing behind them.
          this.add
            .image(cellX + TILE / 2, cellY + TILE, TEXTURES.wall)
            .setOrigin(0.5, 1)
            .setDepth(cellY + TILE);
        } else {
          const floor = this.add.image(cellX, cellY, TEXTURES.floor).setOrigin(0, 0).setDepth(0);
          if ((row + col) % 2 === 1) floor.setTint(0xdde5f2);
        }
      }
    }

    // The playable area is the room interior; world bounds keep every body inside it.
    this.physics.world.setBounds(
      originX + TILE,
      originY + TILE,
      (cols - 2) * TILE,
      (rows - 2) * TILE,
    );
  }

  /** Converts a fractional room cell (cell center = N + 0.5) into world coordinates. */
  private cellCenter(col: number, row: number): { x: number; y: number } {
    return { x: ROOM.originX + col * TILE, y: ROOM.originY + row * TILE };
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  private setupInput(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is not available in this environment');

    const { KeyCodes } = Phaser.Input.Keyboard;
    this.keys = {
      up: keyboard.addKey(KeyCodes.W),
      down: keyboard.addKey(KeyCodes.S),
      left: keyboard.addKey(KeyCodes.A),
      right: keyboard.addKey(KeyCodes.D),
      restart: keyboard.addKey(KeyCodes.R),
    };
  }

  private handlePointerMove(): void {
    this.pointerActive = true;
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.isOver) {
      this.scene.restart();
      return;
    }
    if (!pointer.leftButtonDown()) return;

    this.pointerActive = true;
    this.updateFacing(pointer.x, pointer.y);
    this.tryAttack();
  }

  private updateFacing(pointerX: number, pointerY: number): void {
    const direction = directionTo(
      { x: this.knight.x, y: this.knight.y },
      { x: pointerX, y: pointerY },
    );
    if (direction.x === 0 && direction.y === 0) return;

    this.facing.set(direction.x, direction.y);
    this.knight.setFlipX(direction.x < 0);
  }

  // ---------------------------------------------------------------------------
  // Actors & combat
  // ---------------------------------------------------------------------------

  private spawnActors(): void {
    const knightSpawn = this.cellCenter(STARTER_KNIGHT_SPAWN.col, STARTER_KNIGHT_SPAWN.row);
    this.knight = new Knight(this, knightSpawn.x, knightSpawn.y);

    this.remaining = STARTER_SLIME_SPAWNS.length;

    for (const spawn of STARTER_SLIME_SPAWNS) {
      const position = this.cellCenter(spawn.col, spawn.row);
      const slime = new Slime(this, position.x, position.y, (dead) => this.handleSlimeDied(dead));

      this.physics.add.collider(slime, this.knight);
      this.physics.add.overlap(this.knight, slime, () => this.handleContact(slime));
      this.slimes.push(slime);
    }

    // Enemies bump into each other instead of stacking on one point.
    for (let i = 0; i < this.slimes.length; i++) {
      for (let j = i + 1; j < this.slimes.length; j++) {
        this.physics.add.collider(this.slimes[i], this.slimes[j]);
      }
    }
  }

  private tryAttack(): void {
    const now = this.time.now;
    if (this.isOver || now < this.nextAttackAt) return;

    this.nextAttackAt = now + KNIGHT.attackCooldownMs;
    this.spawnSlashEffect();

    const halfAngle = Phaser.Math.DegToRad(KNIGHT.attackHalfAngleDeg);
    let hits = 0;

    for (const slime of this.slimes) {
      if (!slime.alive) continue;

      const inArc = isInMeleeArc(
        { x: this.knight.x, y: this.knight.y },
        { x: this.facing.x, y: this.facing.y },
        { x: slime.x, y: slime.y },
        KNIGHT.attackRange,
        halfAngle,
      );

      if (inArc && slime.takeHit(KNIGHT.attackDamage, this.knight.x, this.knight.y, now)) {
        hits += 1;
      }
    }

    if (hits > 0) this.cameras.main.shake(70, 0.004);
  }

  private spawnSlashEffect(): void {
    const angle = Math.atan2(this.facing.y, this.facing.x);
    const slash = this.add
      .image(
        this.knight.x + Math.cos(angle) * SLASH_TEXTURE_OFFSET,
        this.knight.y - SLASH_CHEST_OFFSET + Math.sin(angle) * SLASH_TEXTURE_OFFSET,
        TEXTURES.slash,
      )
      .setRotation(angle)
      .setDepth(this.knight.y + 1)
      .setAlpha(0.95);

    this.tweens.add({
      targets: slash,
      alpha: 0,
      scale: { from: 0.9, to: 1.08 },
      duration: 150,
      ease: 'Cubic.easeOut',
      onComplete: () => slash.destroy(),
    });
  }

  private handleContact(slime: Slime): void {
    if (this.isOver || !slime.alive) return;

    const now = this.time.now;
    if (now < this.knight.invulnerableUntil) return;

    this.knight.takeDamage(SLIME.contactDamage);
    this.knight.invulnerableUntil = now + KNIGHT.invulnerableMs;

    this.knight.setTint(0xff6b6b);
    this.time.delayedCall(140, () => {
      if (this.knight.active) this.knight.clearTint();
    });

    this.cameras.main.shake(90, 0.006);
    this.refreshHud();

    if (this.knight.hp <= 0) this.endGame(false);
  }

  private handleSlimeDied(_slime: Slime): void {
    this.remaining = Math.max(0, this.remaining - 1);
    this.refreshHud();

    if (this.remaining === 0) this.endGame(true);
  }

  // ---------------------------------------------------------------------------
  // HUD & game states
  // ---------------------------------------------------------------------------

  private createHud(): void {
    const baseStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: UI.fontFamily,
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#f2f5fa',
    };

    this.hpText = this.add.text(28, 20, '', baseStyle).setDepth(DEPTHS.hud);
    this.remainingText = this.add
      .text(VIEW.width - 28, 20, '', baseStyle)
      .setOrigin(1, 0)
      .setDepth(DEPTHS.hud);

    this.add
      .text(VIEW.width / 2, VIEW.height - 20, UI.hint, {
        fontFamily: UI.fontFamily,
        fontSize: '16px',
        color: '#f2f5fa',
      })
      .setOrigin(0.5, 1)
      .setAlpha(0.6)
      .setDepth(DEPTHS.hud);

    this.refreshHud();
  }

  private refreshHud(): void {
    this.hpText.setText(`${UI.hp}: ${this.knight.hp}/${KNIGHT.maxHp}`);
    this.hpText.setColor(this.knight.hp <= KNIGHT.maxHp * 0.3 ? '#ff6b6b' : '#f2f5fa');
    this.remainingText.setText(`${UI.enemiesLeft}: ${this.remaining}`);
  }

  private endGame(victory: boolean): void {
    if (this.isOver) return;
    this.isOver = true;

    this.physics.pause();
    this.knight.setVelocity(0, 0);
    this.knight.clearTint();
    for (const slime of this.slimes) {
      if (slime.alive) slime.setVelocity(0, 0);
    }

    this.add
      .rectangle(VIEW.width / 2, VIEW.height / 2, VIEW.width, VIEW.height, 0x05070c, 0.72)
      .setDepth(DEPTHS.overlay);

    this.add
      .text(VIEW.width / 2, VIEW.height / 2 - 50, victory ? UI.victory : UI.defeat, {
        fontFamily: UI.fontFamily,
        fontSize: '72px',
        fontStyle: 'bold',
        color: victory ? '#ffd166' : '#ff6b6b',
        stroke: '#0b0e14',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.overlay + 1);

    this.add
      .text(VIEW.width / 2, VIEW.height / 2 + 40, UI.restart, {
        fontFamily: UI.fontFamily,
        fontSize: '24px',
        color: '#f2f5fa',
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.overlay + 1);
  }
}
