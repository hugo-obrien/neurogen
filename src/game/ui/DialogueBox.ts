import Phaser from 'phaser';
import { DEPTHS, VIEW } from '../constants';
import { getUi } from './strings';

const PANEL_WIDTH = 1120;
const PANEL_HEIGHT = 180;

/**
 * Bottom-screen dialogue panel. It only presents lines and pages through
 * them; the scene decides which dialogue to open and what happens when the
 * last line is closed.
 */
export class DialogueBox extends Phaser.GameObjects.Container {
  private readonly speakerText: Phaser.GameObjects.Text;
  private readonly bodyText: Phaser.GameObjects.Text;
  private lines: readonly string[] = [];
  private lineIndex = 0;
  private opened = false;

  constructor(scene: Phaser.Scene) {
    const panelY = VIEW.height - 160;
    const left = VIEW.width / 2 - PANEL_WIDTH / 2 + 32;
    const ui = getUi();

    const panel = scene.add
      .rectangle(VIEW.width / 2, panelY, PANEL_WIDTH, PANEL_HEIGHT, 0x10141f, 0.95)
      .setStrokeStyle(2, 0xf0c04a, 0.85);
    const speakerText = scene.add.text(left, panelY - PANEL_HEIGHT / 2 + 16, '', {
      fontFamily: ui.fontFamily,
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#f0c04a',
    });
    const bodyText = scene.add.text(left, panelY - PANEL_HEIGHT / 2 + 58, '', {
      fontFamily: ui.fontFamily,
      fontSize: '23px',
      color: '#f2f5fa',
      lineSpacing: 8,
      wordWrap: { width: PANEL_WIDTH - 64 },
    });
    const nextText = scene.add
      .text(
        VIEW.width / 2 + PANEL_WIDTH / 2 - 28,
        panelY + PANEL_HEIGHT / 2 - 16,
        ui.dialogueNext,
        {
          fontFamily: ui.fontFamily,
          fontSize: '16px',
          color: '#f2f5fa',
        },
      )
      .setOrigin(1, 1)
      .setAlpha(0.6);

    super(scene, 0, 0, [panel, speakerText, bodyText, nextText]);

    this.speakerText = speakerText;
    this.bodyText = bodyText;
    this.setDepth(DEPTHS.dialogue);
    this.setVisible(false);
    scene.add.existing(this);
  }

  get isOpen(): boolean {
    return this.opened;
  }

  open(speaker: string, lines: readonly string[]): void {
    this.lines = lines;
    this.lineIndex = 0;
    this.opened = true;
    this.speakerText.setText(speaker);
    this.bodyText.setText(lines[0] ?? '');
    this.setVisible(true);
  }

  /** Shows the next line; returns true when the dialogue was closed. */
  advance(): boolean {
    if (!this.opened) return false;

    this.lineIndex += 1;
    if (this.lineIndex < this.lines.length) {
      this.bodyText.setText(this.lines[this.lineIndex]);
      return false;
    }

    this.opened = false;
    this.setVisible(false);
    return true;
  }
}
