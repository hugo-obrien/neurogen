import Phaser from 'phaser';
import { createPlaceholderTextures, TEXTURES } from '../art/placeholders';
import { CHARACTER_IDS, COLORS, KNIGHT, SELECT_SCREEN, VIEW, type CharacterId } from '../constants';
import { characterStats } from '../systems/characters';
import { UI } from '../ui/strings';

const DIGIT_KEYS = [
  Phaser.Input.Keyboard.KeyCodes.ONE,
  Phaser.Input.Keyboard.KeyCodes.TWO,
  Phaser.Input.Keyboard.KeyCodes.THREE,
  Phaser.Input.Keyboard.KeyCodes.FOUR,
] as const;

/**
 * Hero select screen shown before the tavern. Click a card or press 1-4 to
 * start a run with that hero in `GameScene`.
 */
export class SelectScene extends Phaser.Scene {
  private chosen = false;

  constructor() {
    super('Select');
  }

  create(): void {
    this.chosen = false;
    this.input.setDefaultCursor('default');
    createPlaceholderTextures(this);
    this.cameras.main.setBackgroundColor(COLORS.background);

    this.add
      .text(VIEW.width / 2, SELECT_SCREEN.titleY, UI.select.title, {
        fontFamily: UI.fontFamily,
        fontSize: '44px',
        fontStyle: 'bold',
        color: '#ffd166',
        stroke: '#0b0e14',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(VIEW.width / 2, SELECT_SCREEN.subtitleY, UI.select.subtitle, {
        fontFamily: UI.fontFamily,
        fontSize: '20px',
        color: '#b8c2d4',
      })
      .setOrigin(0.5);

    const totalWidth =
      CHARACTER_IDS.length * SELECT_SCREEN.cardWidth +
      (CHARACTER_IDS.length - 1) * SELECT_SCREEN.cardGap;
    const startX = (VIEW.width - totalWidth) / 2;
    const centerY = SELECT_SCREEN.cardsTop + SELECT_SCREEN.cardHeight / 2;

    CHARACTER_IDS.forEach((id, index) => {
      const centerX =
        startX +
        index * (SELECT_SCREEN.cardWidth + SELECT_SCREEN.cardGap) +
        SELECT_SCREEN.cardWidth / 2;
      this.createCard(id, index, centerX, centerY);
    });

    this.add
      .text(VIEW.width / 2, SELECT_SCREEN.hintY, UI.select.hint, {
        fontFamily: UI.fontFamily,
        fontSize: '18px',
        color: '#f2f5fa',
      })
      .setOrigin(0.5)
      .setAlpha(0.7);

    const keyboard = this.input.keyboard;
    if (keyboard) {
      CHARACTER_IDS.forEach((id, index) => {
        keyboard.addKey(DIGIT_KEYS[index]).once('down', () => this.choose(id));
      });
    }
  }

  private createCard(id: CharacterId, index: number, cx: number, cy: number): void {
    const { cardWidth, cardHeight } = SELECT_SCREEN;
    const panel = this.add
      .rectangle(cx, cy, cardWidth, cardHeight, 0x151c2b, 0.94)
      .setStrokeStyle(3, 0x3a465c, 1)
      .setInteractive({ useHandCursor: true });

    panel.on('pointerover', () => {
      panel.setStrokeStyle(4, 0xf0c04a, 1);
      panel.setFillStyle(0x1d283c, 0.98);
    });
    panel.on('pointerout', () => {
      panel.setStrokeStyle(3, 0x3a465c, 1);
      panel.setFillStyle(0x151c2b, 0.94);
    });
    panel.on('pointerdown', () => this.choose(id));

    this.add
      .image(cx, cy + SELECT_SCREEN.previewOffsetY, TEXTURES[id])
      .setOrigin(0.5, KNIGHT.originY)
      .setScale(SELECT_SCREEN.previewScale);

    this.add
      .text(
        cx - cardWidth / 2 + SELECT_SCREEN.badgeInsetX,
        SELECT_SCREEN.cardsTop + SELECT_SCREEN.badgeInsetY,
        String(index + 1),
        {
          fontFamily: UI.fontFamily,
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#ffd166',
        },
      )
      .setOrigin(0.5, 0);

    this.add
      .text(cx, cy + SELECT_SCREEN.nameOffsetY, UI.characters[id].name, {
        fontFamily: UI.fontFamily,
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#f2f5fa',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, cy + SELECT_SCREEN.taglineOffsetY, UI.characters[id].tagline, {
        fontFamily: UI.fontFamily,
        fontSize: '16px',
        color: '#b8c2d4',
        align: 'center',
        wordWrap: { width: SELECT_SCREEN.taglineWrapWidth },
      })
      .setOrigin(0.5, 0);

    const stats = characterStats(id);
    const lines = [
      `${UI.select.hp}: ${stats.maxHp}`,
      `${UI.select.damage}: ${UI.select.damageValue(stats.damage, stats.damageMultiplier)}`,
      `${UI.select.attackSpeed}: ${UI.select.attackSpeedValue(stats.attackSpeedMultiplier)}`,
      `${UI.select.attack}: ${UI.select.attackKinds[stats.attackKind]}`,
    ];
    lines.forEach((line, lineIndex) => {
      this.add
        .text(
          cx,
          cy + SELECT_SCREEN.statsOffsetY + lineIndex * SELECT_SCREEN.statsLineSpacing,
          line,
          {
            fontFamily: UI.fontFamily,
            fontSize: '17px',
            color: '#d9e0ec',
          },
        )
        .setOrigin(0.5);
    });
  }

  private choose(id: CharacterId): void {
    if (this.chosen) return;
    this.chosen = true;
    this.scene.start('Game', { character: id });
  }
}
