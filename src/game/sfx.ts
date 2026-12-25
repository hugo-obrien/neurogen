import type Phaser from 'phaser';

/** Sound keys for the jsfxr effects; each key also names its OGG file. */
export const SFX = {
  slash: 'sfx-slash',
  hit: 'sfx-hit',
  ratDeath: 'sfx-rat-death',
  playerHurt: 'sfx-player-hurt',
} as const;

export type SfxKey = (typeof SFX)[keyof typeof SFX];

/** Relative base URL, so the built game also works when hosted from a sub-path. */
export const SFX_BASE = 'assets/sfx/';

/** Low per-effect volumes: repeated swings must not fatigue the player. */
const SFX_VOLUME: Record<SfxKey, number> = {
  'sfx-slash': 0.3,
  'sfx-hit': 0.45,
  'sfx-rat-death': 0.45,
  'sfx-player-hurt': 0.5,
};

/** Plays one of the preloaded effects once at its tuned volume. */
export function playSfx(scene: Phaser.Scene, key: SfxKey): void {
  scene.sound.play(key, { volume: SFX_VOLUME[key] });
}
