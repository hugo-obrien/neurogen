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
  hpBarOffsetY: 48,
} as const;

/**
 * Playable heroes. Damage and cooldown are derived from the base
 * `KNIGHT.attackDamage` / `KNIGHT.attackCooldownMs` in `systems/characters.ts`.
 * Texture keys match the hero ids (`TEXTURES[id]`).
 */
export const CHARACTERS = {
  knight: { maxHp: 100, damageMultiplier: 1, attackSpeedMultiplier: 1, attackKind: 'melee' },
  greatsword: {
    maxHp: 75,
    damageMultiplier: 1.5,
    attackSpeedMultiplier: 1,
    attackKind: 'melee',
  },
  rogue: { maxHp: 65, damageMultiplier: 0.75, attackSpeedMultiplier: 2, attackKind: 'melee' },
  wizard: { maxHp: 50, damageMultiplier: 1.25, attackSpeedMultiplier: 1, attackKind: 'fireball' },
} as const;

export type CharacterId = keyof typeof CHARACTERS;

/** Display order on the character-select screen. */
export const CHARACTER_IDS: readonly CharacterId[] = ['knight', 'greatsword', 'rogue', 'wizard'];

/** Wizard fireball: flies straight along the aim direction until it hits a rat, leaves the room or expires. */
export const FIREBALL = {
  speed: 440,
  lifetimeMs: 1200,
  spawnOffset: 26,
  /** Projectile spawns at chest height above the feet point, like the slash arc. */
  chestOffset: 12,
  hitRadius: 28,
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
  speed: 82,
  maxHp: 68,
  contactDamage: 15,
  hitStunMs: 160,
  knockback: 240,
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

/** How many rats the tavernkeeper asks to kill in the basement. */
export const RATS_TO_KILL = 3;

/** Screen 1: tavern. Bar counter, the keeper behind it and the door to the basement. */
export const TAVERN = {
  /** Counter rectangle: center (for the static physics zone), sprite is anchored at its bottom. */
  counter: { x: 784, y: 266, width: 240, height: 48 },
  keeper: { x: 784, y: 238 },
  /** World-space height of the "!" / "?" marker and toast above the keeper's head. */
  keeperMarkerOffsetY: 60,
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
