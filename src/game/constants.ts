/**
 * Central layout and geometry constants.
 * Gameplay tuning lives in `content/game.json` (see `docs/architecture.md`).
 * All sizes are in final screen pixels unless a name says otherwise.
 */

export const VIEW = { width: 1280, height: 720 } as const;

/** Base pixel-art "pixel" is rendered at this scale (logical px -> screen px). */
export const PIXEL_SCALE = 3;

/** Size of one room cell in screen pixels. */
export const TILE = 48;

export const ROOM = {
  cols: 16,
  rows: 11,
  originX: (VIEW.width - 16 * TILE) / 2,
  originY: (VIEW.height - 11 * TILE) / 2,
} as const;

export const COLORS = {
  background: '#0b0e14',
} as const;

/**
 * Render depth bands shared by world-space UI, HUD and overlays.
 * Actors and walls use dynamic depths based on their y position (all below this).
 */
export const DEPTHS = {
  hpBar: 900,
  hud: 1000,
  toast: 1100,
  banner: 1400,
  dialogue: 1500,
  overlay: 2000,
} as const;

/** Fixed hero roster and display order on the character-select screen. */
export const CHARACTER_IDS = ['knight', 'greatsword', 'rogue', 'wizard'] as const;

export type CharacterId = (typeof CHARACTER_IDS)[number];

export const KNIGHT = {
  /** Physics hitbox covers only the feet, so the hero can walk "behind" upper walls. */
  bodyWidth: 28,
  bodyHeight: 14,
  bodyOffsetX: 13,
  bodyOffsetY: 54,
  /** Origin at the feet (20 logical px out of 24). */
  originY: 20 / 24,
  /** World-space health bar above the helmet: inner size and vertical offset. */
  hpBarWidth: 56,
  hpBarHeight: 8,
  hpBarOffsetY: 48,
} as const;

/** Layout of the character-select screen (screen pixels). */
export const SELECT_SCREEN = {
  titleY: 56,
  subtitleY: 104,
  cardsTop: 148,
  cardWidth: 268,
  cardHeight: 432,
  cardGap: 20,
  badgeInsetX: 18,
  badgeInsetY: 14,
  previewOffsetY: -80,
  previewScale: 3,
  nameOffsetY: -24,
  taglineOffsetY: 4,
  taglineWrapWidth: 236,
  statsOffsetY: 72,
  statsLineSpacing: 28,
  hintY: 676,
} as const;

export const RAT = {
  bodyWidth: 24,
  bodyHeight: 14,
  bodyOffsetX: 12,
  bodyOffsetY: 26,
  originY: 0.8,
  /** World-space health bar above the rat: inner size and vertical offset. */
  hpBarWidth: 36,
  hpBarHeight: 6,
  hpBarOffsetY: 46,
} as const;
