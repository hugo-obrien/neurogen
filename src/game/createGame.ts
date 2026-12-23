import Phaser from 'phaser';
import { COLORS, VIEW } from './constants';
import { ArenaScene } from './scenes/ArenaScene';

/** Builds the Phaser game config and mounts the game into `parent`. */
export function createGame(parent = 'game'): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: VIEW.width,
    height: VIEW.height,
    backgroundColor: COLORS.background,
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [ArenaScene],
  };

  return new Phaser.Game(config);
}
