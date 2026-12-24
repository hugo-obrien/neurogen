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

/** Converts fractional room cells (cell center = N + 0.5) into world pixels. */
const cell = (col: number, row: number): { x: number; y: number } => ({
  x: ROOM.originX + col * TILE,
  y: ROOM.originY + row * TILE,
});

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

/** Distance (px, ground points) within which an interactable shows its "E" prompt. */
export const INTERACT_RADIUS = 80;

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

export const RAT = {
  speed: 82,
  maxHp: 68,
  contactDamage: 15,
  hitStunMs: 160,
  knockback: 240,
  bodyWidth: 24,
  bodyHeight: 14,
  bodyOffsetX: 12,
  bodyOffsetY: 13,
  originY: 0.84,
  /** World-space health bar above the rat: inner size and vertical offset. */
  hpBarWidth: 36,
  hpBarHeight: 6,
  hpBarOffsetY: 31,
} as const;

/** How many rats the tavernkeeper asks to kill in the basement. */
export const RATS_TO_KILL = 3;

/** Screen 1: tavern. Bar counter, the keeper behind it and the door to the basement. */
export const TAVERN = {
  /** Counter rectangle: center (for the static physics zone), sprite is anchored at its bottom. */
  counter: { x: 784, y: 263, width: 240, height: 54 },
  keeper: { x: 784, y: 238 },
  /** A point in front of the counter; proximity to it enables talking to the keeper. */
  keeperTalkPoint: { x: 784, y: 300 },
  /** Door on the bottom wall (col 7): sprite anchor at the wall base. */
  door: { x: cell(7.5, 11).x, y: cell(7.5, 11).y - 2 },
  /** Trigger point just above the door on the floor. */
  doorPoint: { x: cell(7.5, 10).x, y: cell(7.5, 10).y + 26 },
  spawn: cell(5.5, 6.0),
  spawnFromBasement: cell(7.5, 9.4),
} as const;

/** Screen 2: basement. Exit stairs on the bottom wall and three rat spawn points. */
export const BASEMENT = {
  exit: { x: cell(7.5, 11).x, y: cell(7.5, 11).y - 2 },
  exitPoint: { x: cell(7.5, 10).x, y: cell(7.5, 10).y + 26 },
  spawnFromTavern: cell(7.5, 9.4),
  ratSpawns: [cell(11.5, 2.5), cell(12.0, 5.5), cell(5.0, 3.5)],
} as const;
