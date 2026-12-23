/**
 * Central tuning and layout constants.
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
  overlay: 2000,
} as const;

export const KNIGHT = {
  speed: 250,
  maxHp: 100,
  /** Physics hitbox covers only the feet, so the knight can walk "behind" upper walls. */
  bodyWidth: 28,
  bodyHeight: 14,
  bodyOffsetX: 13,
  bodyOffsetY: 54,
  /** Origin at the feet (20 logical px out of 24). */
  originY: 20 / 24,
  attackRange: 92,
  attackHalfAngleDeg: 58,
  attackDamage: 34,
  attackCooldownMs: 320,
  invulnerableMs: 750,
  /** World-space health bar above the helmet: inner size and vertical offset. */
  hpBarWidth: 56,
  hpBarHeight: 8,
  hpBarOffsetY: 70,
} as const;

export const SLIME = {
  speed: 82,
  maxHp: 68,
  contactDamage: 15,
  hitStunMs: 160,
  knockback: 240,
  bodyWidth: 24,
  bodyHeight: 14,
  bodyOffsetX: 6,
  bodyOffsetY: 12,
  originY: 0.84,
  /** World-space health bar above the slime: inner size and vertical offset. */
  hpBarWidth: 36,
  hpBarHeight: 6,
  hpBarOffsetY: 31,
} as const;

/** Slime spawn points in room cells (column, row) — always inside the floor area. */
export const STARTER_SLIME_SPAWNS: ReadonlyArray<{ col: number; row: number }> = [
  { col: 11.5, row: 2.5 },
  { col: 12.5, row: 5.5 },
  { col: 10.5, row: 8.0 },
];

/** Knight spawn point in room cells. */
export const STARTER_KNIGHT_SPAWN = { col: 3.5, row: 5.5 } as const;
