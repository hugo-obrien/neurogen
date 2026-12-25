import Phaser from 'phaser';
import { TEXTURES } from '../art/textures';
import {
  getContent,
  type BasementRoomDef,
  type GameContent,
  type RoomBase,
  type TavernRoomDef,
} from '../content';
import {
  COLORS,
  DEPTHS,
  KNIGHT,
  PIXEL_SCALE,
  ROOM,
  TILE,
  VIEW,
  type CharacterId,
} from '../constants';
import { Knight } from '../entities/Knight';
import { Rat } from '../entities/Rat';
import { directionTo, isInMeleeArc, nearestWithin } from '../systems/combat';
import { isCharacterId } from '../systems/characters';
import { detectMobileDevice } from '../systems/device';
import {
  acceptQuest,
  canOpenBasementDoor,
  createQuestState,
  keeperDialogue,
  keeperMarker,
  markRatsKilled,
  serveAle,
} from '../systems/quest';
import type { KeeperDialogueId, QuestState } from '../systems/quest';
import { playSfx, SFX } from '../sfx';
import { DialogueBox } from '../ui/DialogueBox';
import { MobileControls } from '../ui/MobileControls';
import { getUi, type UiStrings } from '../ui/strings';

interface ControlKeys {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  interact: Phaser.Input.Keyboard.Key;
  restart: Phaser.Input.Keyboard.Key;
  back: Phaser.Input.Keyboard.Key;
}

/** A wizard fireball in flight; positions are kept on the shot, synced to the sprite. */
interface FireballShot {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  expiresAt: number;
}

type LocationId = 'tavern' | 'basement';
type Interactable = 'keeper' | 'door' | 'exit';
type DialogueEffect = 'none' | 'acceptQuest' | 'serveAle';

/**
 * The slash texture is 48 logical px wide with the arc center at (4, 24),
 * i.e. 20 logical px left of the texture center. When rotated, the sprite
 * center must sit this far in front of the arc center.
 */
const SLASH_TEXTURE_OFFSET = 20 * PIXEL_SCALE;
/** The swing happens at chest height instead of at the feet. */
const SLASH_CHEST_OFFSET = 12;
const FADE_COLOR = { r: 11, g: 14, b: 20 } as const;

/**
 * The whole game loop on one scene: screen 1 "tavern" (tavernkeeper, quest,
 * locked door) and screen 2 "basement" (exit stairs, rats). Room layouts,
 * balance and texts come from `content/game.json`; location contents are
 * rebuilt on every transition, while the hero, HUD, quest state and
 * interaction widgets persist.
 */
export class GameScene extends Phaser.Scene {
  private knight!: Knight;
  private keys!: ControlKeys;

  private character: CharacterId = 'knight';
  private quest: QuestState = createQuestState();
  private location: LocationId = 'tavern';
  private ratsLeft = 0;
  private doorOpened = false;
  private isOver = false;
  private transitioning = false;

  private content!: GameContent;
  private wallGroup!: Phaser.Physics.Arcade.StaticGroup;
  private rats: Rat[] = [];
  private ratColliders: Phaser.Physics.Arcade.Collider[] = [];
  private fireballs: FireballShot[] = [];
  private locationObjects: Phaser.GameObjects.GameObject[] = [];
  private counterZone!: Phaser.GameObjects.Zone;

  private markerText: Phaser.GameObjects.Text | null = null;
  private doorSprite: Phaser.GameObjects.Image | null = null;

  private hpText!: Phaser.GameObjects.Text;
  private locationText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private keyIcon!: Phaser.GameObjects.Image;
  private keyText!: Phaser.GameObjects.Text;
  private mugIcon!: Phaser.GameObjects.Image;
  private aleText!: Phaser.GameObjects.Text;

  private prompt!: Phaser.GameObjects.Container;
  private promptKeyBg!: Phaser.GameObjects.Rectangle;
  private promptKeyText!: Phaser.GameObjects.Text;
  private promptLabel!: Phaser.GameObjects.Text;
  private dialogue!: DialogueBox;
  private dialogueEffect: DialogueEffect = 'none';
  private nearby: Interactable | null = null;

  private readonly facing = new Phaser.Math.Vector2(0, 1);
  private pointerActive = false;
  private nextAttackAt = 0;

  private mobileControls: MobileControls | null = null;
  private mobileAttackQueued = false;
  private mobileInteractQueued = false;
  private mobileRestartQueued = false;
  private mobileBackQueued = false;

  constructor() {
    super('Game');
  }

  private get ui(): UiStrings {
    return getUi();
  }

  init(data?: { character?: unknown }): void {
    this.character = isCharacterId(data?.character) ? data.character : 'knight';
  }

  create(): void {
    // Scene instances are reused across restarts: resume physics and reset state.
    this.physics.resume();
    this.input.setDefaultCursor('crosshair');

    const content = (this.content = getContent());
    const tavern = content.rooms.tavern;

    this.quest = createQuestState();
    this.location = 'tavern';
    this.ratsLeft = content.rooms.basement.ratSpawns.length;
    this.doorOpened = false;
    this.isOver = false;
    this.transitioning = false;
    this.rats = [];
    this.ratColliders = [];
    this.fireballs = [];
    this.locationObjects = [];
    this.markerText = null;
    this.doorSprite = null;
    this.dialogueEffect = 'none';
    this.nearby = null;
    this.facing.set(0, 1);
    this.pointerActive = false;
    this.nextAttackAt = 0;
    this.mobileAttackQueued = false;
    this.mobileInteractQueued = false;
    this.mobileRestartQueued = false;
    this.mobileBackQueued = false;

    this.cameras.main.setBackgroundColor(COLORS.background);

    this.setupInput();

    this.knight = new Knight(this, tavern.spawn.x, tavern.spawn.y, this.character);

    // The counter collider exists for the whole run and is enabled only in the tavern.
    this.counterZone = this.add.zone(
      tavern.counter.x,
      tavern.counter.y,
      tavern.counter.width,
      tavern.counter.height,
    );
    this.physics.add.existing(this.counterZone, true);
    this.physics.add.collider(this.knight, this.counterZone);

    // Wall bodies are rebuilt with each location, the group and the hero collider persist.
    this.wallGroup = this.physics.add.staticGroup();
    this.physics.add.collider(this.knight, this.wallGroup);

    this.createHud();
    this.createPrompt();
    this.dialogue = new DialogueBox(this);

    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);

    this.setupMobileControls();
    this.buildLocation('tavern', tavern.spawn);
    this.cameras.main.fadeIn(180, FADE_COLOR.r, FADE_COLOR.g, FADE_COLOR.b);
  }

  private setupMobileControls(): void {
    this.mobileControls?.destroy();
    this.mobileControls = null;
    if (!detectMobileDevice()) return;

    this.mobileControls = new MobileControls(
      {
        onAttack: () => {
          this.mobileAttackQueued = true;
        },
        onInteract: () => {
          this.mobileInteractQueued = true;
        },
        onRestart: () => {
          this.mobileRestartQueued = true;
        },
        onBack: () => {
          this.mobileBackQueued = true;
        },
      },
      this.ui.mobile,
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.mobileControls?.destroy();
      this.mobileControls = null;
    });
  }

  update(_time: number, delta: number): void {
    if (!this.keys) return;

    const mobileBack = this.mobileBackQueued;
    const mobileRestart = this.mobileRestartQueued;
    this.mobileBackQueued = false;
    this.mobileRestartQueued = false;

    if (Phaser.Input.Keyboard.JustDown(this.keys.back) || mobileBack) {
      this.scene.start('Select');
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.restart) || mobileRestart) {
      this.scene.restart({ character: this.knight.character });
      return;
    }

    const mobileAttack = this.mobileAttackQueued;
    const mobileInteract = this.mobileInteractQueued;
    this.mobileAttackQueued = false;
    this.mobileInteractQueued = false;

    if (this.isOver) {
      // Like a click on the defeat overlay, the touch attack/action buttons start a new run.
      if (mobileAttack || mobileInteract) {
        this.scene.restart({ character: this.knight.character });
      }
      return;
    }

    if (this.transitioning) return;

    const interactPressed = Phaser.Input.Keyboard.JustDown(this.keys.interact) || mobileInteract;

    if (this.dialogue.isOpen) {
      this.knight.setVelocity(0, 0);
      this.knight.syncVisuals();
      if (interactPressed || mobileAttack) this.advanceDialogue();
      return;
    }

    const now = this.time.now;
    const pointer = this.input.activePointer;

    if (this.pointerActive) this.updateFacing(pointer.x, pointer.y);

    const stick = this.mobileControls?.move();
    let inputX = (this.keys.right.isDown ? 1 : 0) - (this.keys.left.isDown ? 1 : 0);
    let inputY = (this.keys.down.isDown ? 1 : 0) - (this.keys.up.isDown ? 1 : 0);
    if (stick && (stick.x !== 0 || stick.y !== 0)) {
      // On mobile the joystick both moves the hero and aims the next attack.
      inputX = stick.x;
      inputY = stick.y;
      this.facing.set(stick.x, stick.y);
      this.knight.setFlipX(stick.x < 0);
    }
    this.knight.move(inputX, inputY);

    for (const rat of this.rats) {
      if (rat.alive) rat.think(this.knight.x, this.knight.y, now);
    }

    this.updateFireballs(now, delta);

    this.knight.syncVisuals();
    for (const rat of this.rats) {
      if (rat.alive) rat.syncVisuals();
    }

    this.nearby = this.findInteractable();
    if (this.nearby) this.showPrompt(this.promptFor(this.nearby));
    else this.hidePrompt();

    if (interactPressed && this.nearby) this.interact(this.nearby);
    else if (mobileAttack) this.tryAttack();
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
      interact: keyboard.addKey(KeyCodes.E),
      restart: keyboard.addKey(KeyCodes.R),
      back: keyboard.addKey(KeyCodes.ESC),
    };
  }

  private handlePointerMove(): void {
    this.pointerActive = true;
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.dialogue.isOpen) {
      if (pointer.leftButtonDown()) this.advanceDialogue();
      return;
    }
    if (this.transitioning) return;
    if (this.isOver) {
      this.scene.restart({ character: this.knight.character });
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
  // Locations
  // ---------------------------------------------------------------------------

  private buildLocation(location: LocationId, spawn: { x: number; y: number }): void {
    this.clearLocation();
    this.location = location;
    this.nearby = null;
    this.hidePrompt();

    const isTavern = location === 'tavern';
    const room = isTavern ? this.content.rooms.tavern : this.content.rooms.basement;
    this.buildRoom(room);

    const counterBody = this.counterZone.body as Phaser.Physics.Arcade.StaticBody | null;
    if (counterBody) counterBody.enable = isTavern;

    this.knight.body.reset(spawn.x, spawn.y);
    this.knight.setVelocity(0, 0);
    this.knight.clearTint();
    this.knight.invulnerableUntil = 0;
    this.knight.syncVisuals();

    if (isTavern) this.buildTavern();
    else this.buildBasement();

    this.refreshHud();
  }

  private clearLocation(): void {
    this.clearFireballs();

    for (const rat of this.rats) {
      if (rat.active) rat.destroy();
    }
    this.rats = [];

    for (const collider of this.ratColliders) collider.destroy();
    this.ratColliders = [];

    this.wallGroup.clear(true, true);

    this.tweens.killTweensOf(this.locationObjects);
    for (const object of this.locationObjects) {
      if (object.active) object.destroy();
    }
    this.locationObjects = [];

    this.markerText = null;
    this.doorSprite = null;
  }

  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.locationObjects.push(object);
    return object;
  }

  private buildRoom(room: RoomBase): void {
    const { cols, rows, originX, originY } = ROOM;
    const floorKey = room.floorRole;
    const wallKey = room.wallRole;
    const altTint = room.floorTintAlt
      ? Phaser.Display.Color.HexStringToColor(room.floorTintAlt).color
      : null;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cellX = originX + col * TILE;
        const cellY = originY + row * TILE;

        if (room.grid[row][col] === '#') {
          this.track(
            this.add
              .image(cellX + TILE / 2, cellY + TILE, wallKey)
              .setOrigin(0.5, 1)
              .setDepth(cellY + TILE),
          );
          const zone = this.add.zone(cellX + TILE / 2, cellY + TILE / 2, TILE, TILE);
          this.wallGroup.add(zone);
        } else {
          const floor = this.track(
            this.add.image(cellX, cellY, floorKey).setOrigin(0, 0).setDepth(0),
          );
          if (altTint !== null && (row + col) % 2 === 1) floor.setTint(altTint);
        }
      }
    }

    this.physics.world.setBounds(originX, originY, cols * TILE, rows * TILE);
  }

  private buildTavern(): void {
    const tavern: TavernRoomDef = this.content.rooms.tavern;
    const counterBottom = tavern.counter.y + tavern.counter.height / 2;
    this.track(
      this.add
        .image(tavern.counter.x, counterBottom, TEXTURES.barCounter)
        .setOrigin(0.5, 1)
        .setDepth(counterBottom),
    );

    this.track(
      this.add
        .image(tavern.keeper.x, tavern.keeper.y, TEXTURES.keeper)
        .setOrigin(0.5, KNIGHT.originY)
        .setDepth(tavern.keeper.y),
    );

    const marker = this.track(
      this.add
        .text(tavern.keeper.x, tavern.keeper.y - tavern.keeperMarkerOffsetY, '', {
          fontFamily: this.ui.fontFamily,
          fontSize: '46px',
          fontStyle: 'bold',
          color: '#ffd84a',
          stroke: '#3a2a00',
          strokeThickness: 6,
        })
        .setOrigin(0.5)
        .setDepth(DEPTHS.toast)
        .setShadow(0, 0, '#ffb300', 10, true, true),
    );
    this.markerText = marker;
    this.tweens.add({
      targets: marker,
      y: marker.y - 6,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Door sits on the bottom wall, so its depth must exceed the wall cell depth (wall base).
    this.doorSprite = this.track(
      this.add
        .image(
          tavern.door.x,
          tavern.door.y,
          this.doorOpened ? TEXTURES.doorOpen : TEXTURES.doorClosed,
        )
        .setOrigin(0.5, 1)
        .setDepth(tavern.door.y + 4),
    );

    this.refreshKeeperMarker();
  }

  private buildBasement(): void {
    const basement: BasementRoomDef = this.content.rooms.basement;
    // Stairs sit on the bottom wall, so their depth must exceed the wall cell depth.
    this.track(
      this.add
        .image(basement.exit.x, basement.exit.y, TEXTURES.stairsUp)
        .setOrigin(0.5, 1)
        .setDepth(basement.exit.y + 4),
    );

    for (let i = 0; i < this.ratsLeft; i++) {
      const spawn = basement.ratSpawns[i % basement.ratSpawns.length];
      const rat = new Rat(this, spawn.x, spawn.y, (dead) => this.handleRatDied(dead));
      // Contact damage runs from the collider callback: a separate overlap never fires
      // once the collider has pushed the touching bodies apart.
      this.ratColliders.push(
        this.physics.add.collider(rat, this.knight, () => this.handleContact(rat)),
      );
      this.ratColliders.push(this.physics.add.collider(rat, this.wallGroup));
      this.rats.push(rat);
    }

    for (let i = 0; i < this.rats.length; i++) {
      for (let j = i + 1; j < this.rats.length; j++) {
        this.ratColliders.push(this.physics.add.collider(this.rats[i], this.rats[j]));
      }
    }
  }

  private transitionTo(destination: LocationId): void {
    if (this.transitioning) return;

    this.transitioning = true;
    this.nearby = null;
    this.hidePrompt();
    this.knight.setVelocity(0, 0);
    this.cameras.main.fadeOut(160, FADE_COLOR.r, FADE_COLOR.g, FADE_COLOR.b);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (!this.scene.isActive()) return;
      const spawn =
        destination === 'basement'
          ? this.content.rooms.basement.spawnFromOther
          : this.content.rooms.tavern.spawnFromOther;
      this.buildLocation(destination, spawn);
      this.cameras.main.fadeIn(180, FADE_COLOR.r, FADE_COLOR.g, FADE_COLOR.b);
      this.transitioning = false;
    });
  }

  // ---------------------------------------------------------------------------
  // Interactions, dialogue and quest
  // ---------------------------------------------------------------------------

  private findInteractable(): Interactable | null {
    const px = this.knight.x;
    const py = this.knight.y;
    const radius = this.content.balance.interactRadius;

    if (this.location === 'tavern') {
      const tavern = this.content.rooms.tavern;
      if (Math.hypot(tavern.keeperTalkPoint.x - px, tavern.keeperTalkPoint.y - py) <= radius) {
        return 'keeper';
      }
      if (Math.hypot(tavern.doorPoint.x - px, tavern.doorPoint.y - py) <= radius) {
        return 'door';
      }
      return null;
    }

    const exitPoint = this.content.rooms.basement.exitPoint;
    return Math.hypot(exitPoint.x - px, exitPoint.y - py) <= radius ? 'exit' : null;
  }

  private promptFor(id: Interactable): string {
    const prompts = this.ui.prompts;
    if (id === 'keeper') return prompts.talk;
    if (id === 'door') return prompts.openDoor;
    return prompts.exitBasement;
  }

  private interact(id: Interactable): void {
    if (id === 'keeper') {
      this.startDialogue(keeperDialogue(this.quest));
      return;
    }

    if (id === 'door') {
      const tavern = this.content.rooms.tavern;
      if (!canOpenBasementDoor(this.quest)) {
        this.showToast(this.ui.doorLocked, tavern.door.x, tavern.door.y - 26);
        return;
      }
      this.doorOpened = true;
      this.doorSprite?.setTexture(TEXTURES.doorOpen);
      this.transitionTo('basement');
      return;
    }

    this.transitionTo('tavern');
  }

  private startDialogue(id: KeeperDialogueId): void {
    const ui = this.ui;
    this.dialogue.open(ui.speakerKeeper, ui.dialogues[id]);
    this.dialogueEffect = id === 'offer' ? 'acceptQuest' : id === 'reward' ? 'serveAle' : 'none';
    this.nearby = null;
    this.hidePrompt();
    this.knight.setVelocity(0, 0);
  }

  private advanceDialogue(): void {
    if (!this.dialogue.advance()) return;

    const effect = this.dialogueEffect;
    this.dialogueEffect = 'none';
    const tavern = this.content.rooms.tavern;
    const toastY = tavern.keeper.y - tavern.keeperMarkerOffsetY;

    if (effect === 'acceptQuest') {
      this.quest = acceptQuest(this.quest);
      this.showToast(this.ui.keyReceived, tavern.keeper.x, toastY);
    } else if (effect === 'serveAle') {
      this.quest = serveAle(this.quest);
      this.showToast(this.ui.aleReceived, tavern.keeper.x, toastY);
    }

    this.refreshKeeperMarker();
    this.refreshHud();
  }

  private refreshKeeperMarker(): void {
    if (!this.markerText) return;

    const marker = keeperMarker(this.quest);
    if (marker === 'none') {
      this.markerText.setVisible(false);
      return;
    }
    this.markerText.setText(marker === 'exclamation' ? '!' : '?');
    this.markerText.setVisible(true);
  }

  private handleRatDied(_rat: Rat): void {
    playSfx(this, SFX.ratDeath);
    this.ratsLeft = Math.max(0, this.ratsLeft - 1);

    if (this.ratsLeft === 0) {
      const before = this.quest.stage;
      this.quest = markRatsKilled(this.quest);
      if (before !== this.quest.stage) this.showQuestComplete();
    }

    this.refreshHud();
  }

  private showQuestComplete(): void {
    const ui = this.ui;
    const banner = this.track(
      this.add
        .text(VIEW.width / 2, 204, ui.questComplete, {
          fontFamily: ui.fontFamily,
          fontSize: '56px',
          fontStyle: 'bold',
          color: '#ffd166',
          stroke: '#0b0e14',
          strokeThickness: 8,
        })
        .setOrigin(0.5)
        .setDepth(DEPTHS.banner)
        .setAlpha(0),
    );

    this.tweens.add({ targets: banner, alpha: 1, duration: 200, ease: 'Cubic.easeOut' });
    this.tweens.add({
      targets: banner,
      alpha: 0,
      delay: 2400,
      duration: 600,
      onComplete: () => banner.destroy(),
    });
  }

  private showToast(message: string, x: number, y: number): void {
    const toast = this.add
      .text(x, y, message, {
        fontFamily: this.ui.fontFamily,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffd166',
        stroke: '#0b0e14',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.toast);

    this.tweens.add({
      targets: toast,
      y: y - 18,
      alpha: 0,
      delay: 900,
      duration: 500,
      ease: 'Cubic.easeIn',
      onComplete: () => toast.destroy(),
    });
  }

  // ---------------------------------------------------------------------------
  // Combat
  // ---------------------------------------------------------------------------

  private tryAttack(): void {
    const now = this.time.now;
    if (this.isOver || now < this.nextAttackAt) return;

    const stats = this.knight.stats;
    this.nextAttackAt = now + stats.cooldownMs;
    playSfx(this, SFX.slash);

    if (stats.attackKind === 'fireball') {
      this.spawnFireball(stats.damage);
      return;
    }

    this.spawnSlashEffect();

    const hero = this.content.balance.hero;
    const halfAngle = Phaser.Math.DegToRad(hero.attackHalfAngleDeg);
    let hits = 0;

    for (const rat of this.rats) {
      if (!rat.alive) continue;

      const inArc = isInMeleeArc(
        { x: this.knight.x, y: this.knight.y },
        { x: this.facing.x, y: this.facing.y },
        { x: rat.x, y: rat.y },
        hero.attackRange,
        halfAngle,
      );

      if (inArc && rat.takeHit(stats.damage, this.knight.x, this.knight.y, now)) {
        hits += 1;
      }
    }

    if (hits > 0) {
      playSfx(this, SFX.hit);
      this.cameras.main.shake(70, 0.004);
    }
  }

  private spawnFireball(damage: number): void {
    const fireball = this.content.balance.fireball;
    const x = this.knight.x + this.facing.x * fireball.spawnOffset;
    const y = this.knight.y - fireball.chestOffset + this.facing.y * fireball.spawnOffset;
    const sprite = this.add
      .image(x, y, TEXTURES.fireball)
      .setRotation(Math.atan2(this.facing.y, this.facing.x))
      .setDepth(y);

    this.fireballs.push({
      sprite,
      x,
      y,
      vx: this.facing.x * fireball.speed,
      vy: this.facing.y * fireball.speed,
      damage,
      expiresAt: this.time.now + fireball.lifetimeMs,
    });
  }

  /** Moves fireballs, hits the nearest live rat in reach and drops shots that hit a wall or expire. */
  private updateFireballs(now: number, deltaMs: number): void {
    if (this.fireballs.length === 0) return;

    const dt = Math.min(deltaMs, 50) / 1000;
    const bounds = this.physics.world.bounds;
    const targets = this.rats.filter((rat) => rat.alive);
    const remaining: FireballShot[] = [];
    const hitRadius = this.content.balance.fireball.hitRadius;

    for (const shot of this.fireballs) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;

      const target = nearestWithin(shot, targets, hitRadius);
      if (target) {
        target.takeHit(shot.damage, shot.x, shot.y, now);
        playSfx(this, SFX.hit);
        this.cameras.main.shake(60, 0.003);
        shot.sprite.destroy();
        continue;
      }

      const outOfRoom =
        shot.x < bounds.left ||
        shot.x > bounds.right ||
        shot.y < bounds.top ||
        shot.y > bounds.bottom;
      if (now >= shot.expiresAt || outOfRoom) {
        shot.sprite.destroy();
        continue;
      }

      shot.sprite.setPosition(shot.x, shot.y).setDepth(shot.y);
      remaining.push(shot);
    }

    this.fireballs = remaining;
  }

  private clearFireballs(): void {
    for (const shot of this.fireballs) {
      if (shot.sprite.active) shot.sprite.destroy();
    }
    this.fireballs = [];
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

  private handleContact(rat: Rat): void {
    if (this.isOver || this.transitioning || !rat.alive) return;

    const now = this.time.now;
    if (now < this.knight.invulnerableUntil) return;

    this.knight.takeDamage(this.content.balance.rat.contactDamage);
    this.knight.invulnerableUntil = now + this.content.balance.hero.invulnerableMs;
    playSfx(this, SFX.playerHurt);

    this.knight.setTint(0xff6b6b);
    this.time.delayedCall(140, () => {
      if (this.knight.active) this.knight.clearTint();
    });

    this.cameras.main.shake(90, 0.006);
    this.refreshHud();

    if (this.knight.hp <= 0) this.showDefeat();
  }

  // ---------------------------------------------------------------------------
  // HUD, prompt and end-of-run overlay
  // ---------------------------------------------------------------------------

  private createHud(): void {
    const ui = this.ui;
    const baseStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: ui.fontFamily,
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#f2f5fa',
    };

    this.hpText = this.add.text(28, 20, '', baseStyle).setDepth(DEPTHS.hud);
    this.locationText = this.add
      .text(VIEW.width - 28, 20, '', { ...baseStyle, fontSize: '22px' })
      .setOrigin(1, 0)
      .setDepth(DEPTHS.hud);
    this.objectiveText = this.add
      .text(VIEW.width - 28, 50, '', {
        fontFamily: ui.fontFamily,
        fontSize: '18px',
        color: '#ffd166',
      })
      .setOrigin(1, 0)
      .setDepth(DEPTHS.hud);

    const itemStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: ui.fontFamily,
      fontSize: '18px',
      color: '#f2f5fa',
    };
    this.keyIcon = this.add
      .image(42, 82, TEXTURES.keyIcon)
      .setDisplaySize(30, 20)
      .setDepth(DEPTHS.hud);
    this.keyText = this.add
      .text(66, 82, ui.items.key, itemStyle)
      .setOrigin(0, 0.5)
      .setDepth(DEPTHS.hud);
    this.mugIcon = this.add.image(42, 116, TEXTURES.mugIcon).setDepth(DEPTHS.hud);
    this.aleText = this.add
      .text(66, 116, ui.items.ale, itemStyle)
      .setOrigin(0, 0.5)
      .setDepth(DEPTHS.hud);

    this.add
      .text(VIEW.width / 2, VIEW.height - 20, ui.hint, {
        fontFamily: ui.fontFamily,
        fontSize: '16px',
        color: '#f2f5fa',
      })
      .setOrigin(0.5, 1)
      .setAlpha(0.6)
      .setDepth(DEPTHS.hud);

    this.refreshHud();
  }

  private refreshHud(): void {
    const ui = this.ui;
    this.hpText.setText(`${ui.hp}: ${this.knight.hp}/${this.knight.maxHp}`);
    this.hpText.setColor(this.knight.hp <= this.knight.maxHp * 0.3 ? '#ff6b6b' : '#f2f5fa');
    this.locationText.setText(ui.locations[this.location]);
    this.objectiveText.setText(this.objectiveTextValue());

    this.keyIcon.setVisible(this.quest.hasKey);
    this.keyText.setVisible(this.quest.hasKey);
    this.mugIcon.setVisible(this.quest.hasAle);
    this.aleText.setVisible(this.quest.hasAle);
  }

  private objectiveTextValue(): string {
    const objectives = this.ui.objectives;
    if (this.location === 'basement') return `${objectives.ratsLeft}: ${this.ratsLeft}`;

    switch (this.quest.stage) {
      case 'notStarted':
        return objectives.talkToKeeper;
      case 'accepted':
        return objectives.goToBasement;
      case 'ratsKilled':
        return objectives.returnToKeeper;
      case 'done':
        return objectives.done;
    }
  }

  private createPrompt(): void {
    const fontFamily = this.ui.fontFamily;
    this.promptKeyBg = this.add
      .rectangle(0, 0, 34, 34, 0xf0c04a, 1)
      .setStrokeStyle(2, 0x2a1d00, 0.9);
    this.promptKeyText = this.add
      .text(0, 0, 'E', {
        fontFamily,
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#141821',
      })
      .setOrigin(0.5);
    this.promptLabel = this.add
      .text(0, 0, '', {
        fontFamily,
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#f2f5fa',
        stroke: '#0b0e14',
        strokeThickness: 4,
      })
      .setOrigin(0, 0.5);

    this.prompt = this.add
      .container(VIEW.width / 2, VIEW.height - 76, [
        this.promptKeyBg,
        this.promptKeyText,
        this.promptLabel,
      ])
      .setDepth(DEPTHS.hud)
      .setVisible(false);
  }

  private showPrompt(label: string): void {
    if (this.prompt.visible && this.promptLabel.text === label) return;

    this.promptLabel.setText(label);
    const totalWidth = 34 + 12 + this.promptLabel.width;
    const startX = -totalWidth / 2;
    this.promptKeyBg.setX(startX + 17);
    this.promptKeyText.setX(startX + 17);
    this.promptLabel.setX(startX + 46);
    this.prompt.setVisible(true);
  }

  private hidePrompt(): void {
    if (this.prompt.visible) this.prompt.setVisible(false);
  }

  private showDefeat(): void {
    if (this.isOver) return;
    this.isOver = true;

    const ui = this.ui;
    this.clearFireballs();
    this.physics.pause();
    this.knight.setVelocity(0, 0);
    this.knight.clearTint();
    for (const rat of this.rats) {
      if (rat.alive) rat.setVelocity(0, 0);
    }
    this.hidePrompt();

    this.add
      .rectangle(VIEW.width / 2, VIEW.height / 2, VIEW.width, VIEW.height, 0x05070c, 0.72)
      .setDepth(DEPTHS.overlay);

    this.add
      .text(VIEW.width / 2, VIEW.height / 2 - 50, ui.defeat, {
        fontFamily: ui.fontFamily,
        fontSize: '72px',
        fontStyle: 'bold',
        color: '#ff6b6b',
        stroke: '#0b0e14',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.overlay + 1);

    this.add
      .text(VIEW.width / 2, VIEW.height / 2 + 40, ui.restart, {
        fontFamily: ui.fontFamily,
        fontSize: '24px',
        color: '#f2f5fa',
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.overlay + 1);

    this.add
      .text(VIEW.width / 2, VIEW.height / 2 + 84, ui.changeHero, {
        fontFamily: ui.fontFamily,
        fontSize: '20px',
        color: '#b8c2d4',
      })
      .setOrigin(0.5)
      .setDepth(DEPTHS.overlay + 1);
  }
}
