import Phaser from 'phaser';
import {
  createArtTextures,
  OWN_SHEET_KEY,
  OWN_SHEET_URL,
  SHEET_KEY,
  SHEET_URL,
} from '../art/tileArt';
import { createEffectTextures } from '../art/textures';
import { getContent } from '../content';
import { SFX, SFX_BASE } from '../sfx';

/**
 * First scene: loads both CC0/own tilesheets and jsfxr sound effects once,
 * builds the role textures from `content/game.json` (including the own-sheet
 * fireball), creates the own-art effect textures and hands over to the hero
 * select screen.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload(): void {
    this.load.image(SHEET_KEY, SHEET_URL);
    this.load.image(OWN_SHEET_KEY, OWN_SHEET_URL);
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
