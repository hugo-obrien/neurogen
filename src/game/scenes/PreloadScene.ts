import Phaser from 'phaser';
import { ART_BASE, CC0_TEXTURES, createEffectTextures } from '../art/textures';
import { SFX, SFX_BASE } from '../sfx';

/**
 * First scene: loads the CC0 sprites and jsfxr sound effects once, creates the
 * own-art effect textures and hands over to the hero select screen.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload(): void {
    for (const key of CC0_TEXTURES) {
      this.load.image(key, `${ART_BASE}${key}.png`);
    }
    for (const key of Object.values(SFX)) {
      this.load.audio(key, `${SFX_BASE}${key}.ogg`);
    }
  }

  create(): void {
    createEffectTextures(this);
    this.scene.start('Select');
  }
}
