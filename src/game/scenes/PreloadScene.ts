import Phaser from 'phaser';
import { createArtTextures, SHEET_KEY, SHEET_URL } from '../art/tileArt';
import { createEffectTextures } from '../art/textures';
import { getContent } from '../content';
import { SFX, SFX_BASE } from '../sfx';

/**
 * First scene: loads the CC0 tilesheet and jsfxr sound effects once, builds the
 * Kenney role textures from `content/game.json` plus the own-art fireball tile,
 * creates the own-art effect textures and hands over to the hero select screen.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload(): void {
    this.load.image(SHEET_KEY, SHEET_URL);
    for (const key of Object.values(SFX)) {
      this.load.audio(key, `${SFX_BASE}${key}.ogg`);
    }
  }

  create(): void {
    createArtTextures(this, getContent().art);
    createEffectTextures(this);
    this.scene.start('Select');
  }
}
