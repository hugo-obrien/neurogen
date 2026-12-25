import type { CharacterId } from '../constants';
import type { KeeperDialogueId } from '../systems/quest';

/** Editable game content stored in `content/game.json` and exported by the dev editor. */
export interface GameContent {
  version: 1;
  balance: BalanceContent;
  rooms: RoomsContent;
  art: ArtContent;
  texts: TextsContent;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface BalanceContent {
  interactRadius: number;
  hero: HeroBalance;
  characters: Record<CharacterId, CharacterBalance>;
  rat: RatBalance;
  fireball: FireballBalance;
}

export interface HeroBalance {
  speed: number;
  attackDamage: number;
  attackRange: number;
  attackHalfAngleDeg: number;
  attackCooldownMs: number;
  invulnerableMs: number;
}

export type AttackKind = 'melee' | 'fireball';

export interface CharacterBalance {
  maxHp: number;
  damageMultiplier: number;
  attackSpeedMultiplier: number;
  attackKind: AttackKind;
}

export interface RatBalance {
  maxHp: number;
  speed: number;
  contactDamage: number;
  hitStunMs: number;
  knockback: number;
}

export interface FireballBalance {
  speed: number;
  lifetimeMs: number;
  spawnOffset: number;
  chestOffset: number;
  hitRadius: number;
}

export interface CounterDef {
  /** Center of the static counter collider. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RoomBase {
  floorRole: FloorRole;
  wallRole: WallRole;
  /** Tint applied to odd checker cells; `null` disables the checker tint. */
  floorTintAlt: string | null;
  /** 11 rows of 16 chars: `#` wall, `.` floor. */
  grid: string[];
  /** Start point of a fresh run in this room. */
  spawn: Vec2;
  /** Arrival point when entering this room from the other one. */
  spawnFromOther: Vec2;
  ratSpawns: Vec2[];
}

export interface TavernRoomDef extends RoomBase {
  counter: CounterDef;
  keeper: Vec2;
  keeperTalkPoint: Vec2;
  /** World-space height of the "!" / "?" marker and toasts above the keeper's head. */
  keeperMarkerOffsetY: number;
  door: Vec2;
  doorPoint: Vec2;
}

export interface BasementRoomDef extends RoomBase {
  exit: Vec2;
  exitPoint: Vec2;
}

export interface RoomsContent {
  tavern: TavernRoomDef;
  basement: BasementRoomDef;
}

export interface TileRef {
  col: number;
  row: number;
}

export interface ArtSpec {
  tile: TileRef;
  /** Optional colorize overlay (blended over opaque pixels). */
  tint?: string;
  tintAlpha?: number;
}

/** Texture keys of the sprites built from the Kenney Tiny Dungeon tilesheet. */
export const ART_KEYS = [
  'floor',
  'wall',
  'tavern-floor',
  'tavern-wall',
  'knight',
  'greatsword',
  'rogue',
  'wizard',
  'keeper',
  'rat',
  'fireball',
  'bar-counter',
  'door-closed',
  'door-open',
  'stairs-up',
] as const;

export type ArtKey = (typeof ART_KEYS)[number];
export type ArtContent = Record<ArtKey, ArtSpec>;

export const FLOOR_ROLES = ['floor', 'tavern-floor'] as const;
export type FloorRole = (typeof FLOOR_ROLES)[number];

export const WALL_ROLES = ['wall', 'tavern-wall'] as const;
export type WallRole = (typeof WALL_ROLES)[number];

/** All player-facing strings; editable in the editor's "Тексты" tab. */
export interface TextsContent {
  hp: string;
  hint: string;
  defeat: string;
  restart: string;
  changeHero: string;
  questComplete: string;
  doorLocked: string;
  keyReceived: string;
  aleReceived: string;
  items: {
    key: string;
    ale: string;
  };
  prompts: {
    talk: string;
    openDoor: string;
    exitBasement: string;
  };
  locations: {
    tavern: string;
    basement: string;
  };
  objectives: {
    talkToKeeper: string;
    goToBasement: string;
    ratsLeft: string;
    returnToKeeper: string;
    done: string;
  };
  select: {
    title: string;
    subtitle: string;
    hint: string;
    hp: string;
    damage: string;
    attackSpeed: string;
    attack: string;
    attackKinds: Record<AttackKind, string>;
  };
  characters: Record<CharacterId, { name: string; tagline: string }>;
  speakerKeeper: string;
  dialogueNext: string;
  dialogues: Record<KeeperDialogueId, string[]>;
}
