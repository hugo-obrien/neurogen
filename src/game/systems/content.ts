import { CHARACTER_IDS, ROOM, type CharacterId } from '../constants';
import {
  ART_SHEETS,
  KENNEY_SHEET,
  OWN_SHEET,
  ROLE_KEYS,
  FLOOR_ROLES,
  WALL_ROLES,
  defaultArtSheet,
  type ArtSheet,
  type ArtContent,
  type ArtSpec,
  type AttackKind,
  type BalanceContent,
  type BasementRoomDef,
  type CharacterBalance,
  type CounterDef,
  type GameContent,
  type RoomBase,
  type RoomsContent,
  type TavernRoomDef,
  type TextsContent,
  type TileRef,
  type Vec2,
} from '../content/types';
import type { KeeperDialogueId } from './quest';

type Json = Record<string, unknown>;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const ATTACK_KINDS: readonly AttackKind[] = ['melee', 'fireball'];
const DIALOGUE_IDS: readonly KeeperDialogueId[] = ['offer', 'waiting', 'reward', 'thanks'];

function fail(path: string, message: string): never {
  throw new Error(`Content ${path}: ${message}`);
}

function record(value: unknown, path: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    fail(path, 'expected an object');
  }
  return value as Json;
}

function num(value: unknown, path: string, min: number, max = Infinity): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(path, 'expected a finite number');
  if (value < min || value > max) fail(path, `expected a number in [${min}, ${max}]`);
  return value;
}

function int(value: unknown, path: string, min: number, max: number): number {
  const n = num(value, path, min, max);
  if (!Number.isInteger(n)) fail(path, 'expected an integer');
  return n;
}

function str(value: unknown, path: string): string {
  if (typeof value !== 'string') fail(path, 'expected a string');
  return value;
}

function hexColor(value: unknown, path: string): string {
  const color = str(value, path);
  if (!HEX_COLOR.test(color)) fail(path, 'expected a #rrggbb color');
  return color;
}

function vec2(value: unknown, path: string): Vec2 {
  const obj = record(value, path);
  return { x: num(obj.x, `${path}.x`, 0, 10000), y: num(obj.y, `${path}.y`, 0, 10000) };
}

function tileRef(value: unknown, path: string, cols: number, rows: number): TileRef {
  const obj = record(value, path);
  return {
    col: int(obj.col, `${path}.col`, 0, cols - 1),
    row: int(obj.row, `${path}.row`, 0, rows - 1),
  };
}

function oneOf<T extends string>(value: unknown, path: string, allowed: readonly T[]): T {
  const text = str(value, path);
  if (!(allowed as readonly string[]).includes(text)) {
    fail(path, `expected one of: ${allowed.join(', ')}`);
  }
  return text as T;
}

function parseCharacter(value: unknown, id: CharacterId): CharacterBalance {
  const path = `balance.characters.${id}`;
  const obj = record(value, path);
  return {
    maxHp: num(obj.maxHp, `${path}.maxHp`, 1),
    damageMultiplier: num(obj.damageMultiplier, `${path}.damageMultiplier`, 0.01),
    attackSpeedMultiplier: num(obj.attackSpeedMultiplier, `${path}.attackSpeedMultiplier`, 0.01),
    attackKind: oneOf(obj.attackKind, `${path}.attackKind`, ATTACK_KINDS),
  };
}

function parseBalance(value: unknown): BalanceContent {
  const path = 'balance';
  const obj = record(value, path);
  const hero = record(obj.hero, `${path}.hero`);
  const chars = record(obj.characters, `${path}.characters`);
  const characters = {} as Record<CharacterId, CharacterBalance>;
  for (const id of CHARACTER_IDS) {
    characters[id] = parseCharacter(chars[id], id);
  }
  const rat = record(obj.rat, `${path}.rat`);
  const fireball = record(obj.fireball, `${path}.fireball`);
  return {
    interactRadius: num(obj.interactRadius, `${path}.interactRadius`, 1),
    hero: {
      speed: num(hero.speed, `${path}.hero.speed`, 1),
      attackDamage: num(hero.attackDamage, `${path}.hero.attackDamage`, 0),
      attackRange: num(hero.attackRange, `${path}.hero.attackRange`, 1),
      attackHalfAngleDeg: num(hero.attackHalfAngleDeg, `${path}.hero.attackHalfAngleDeg`, 1, 180),
      attackCooldownMs: num(hero.attackCooldownMs, `${path}.hero.attackCooldownMs`, 0),
      invulnerableMs: num(hero.invulnerableMs, `${path}.hero.invulnerableMs`, 0),
    },
    characters,
    rat: {
      maxHp: num(rat.maxHp, `${path}.rat.maxHp`, 1),
      speed: num(rat.speed, `${path}.rat.speed`, 0),
      contactDamage: num(rat.contactDamage, `${path}.rat.contactDamage`, 0),
      hitStunMs: num(rat.hitStunMs, `${path}.rat.hitStunMs`, 0),
      knockback: num(rat.knockback, `${path}.rat.knockback`, 0),
    },
    fireball: {
      speed: num(fireball.speed, `${path}.fireball.speed`, 1),
      lifetimeMs: num(fireball.lifetimeMs, `${path}.fireball.lifetimeMs`, 1),
      spawnOffset: num(fireball.spawnOffset, `${path}.fireball.spawnOffset`, 0),
      chestOffset: num(fireball.chestOffset, `${path}.fireball.chestOffset`, 0),
      hitRadius: num(fireball.hitRadius, `${path}.fireball.hitRadius`, 0),
    },
  };
}

function parseGrid(value: unknown, path: string): string[] {
  if (!Array.isArray(value)) fail(path, 'expected an array of 11 rows');
  if (value.length !== ROOM.rows) fail(path, `expected ${ROOM.rows} rows`);
  return value.map((row, index) => {
    const text = str(row, `${path}[${index}]`);
    if (text.length !== ROOM.cols || !/^[#.]+$/.test(text)) {
      fail(`${path}[${index}]`, `expected ${ROOM.cols} chars of # and .`);
    }
    return text;
  });
}

function parseSpawns(value: unknown, path: string): Vec2[] {
  if (!Array.isArray(value)) fail(path, 'expected an array of points');
  if (value.length > 24) fail(path, 'at most 24 spawn points are supported');
  return value.map((point, index) => vec2(point, `${path}[${index}]`));
}

function parseRoomBase(value: unknown, path: string): RoomBase {
  const obj = record(value, path);
  if (obj.floorTintAlt !== null && obj.floorTintAlt !== undefined) {
    hexColor(obj.floorTintAlt, `${path}.floorTintAlt`);
  }
  return {
    floorRole: oneOf(obj.floorRole, `${path}.floorRole`, FLOOR_ROLES),
    wallRole: oneOf(obj.wallRole, `${path}.wallRole`, WALL_ROLES),
    floorTintAlt:
      obj.floorTintAlt === null || obj.floorTintAlt === undefined
        ? null
        : (obj.floorTintAlt as string),
    grid: parseGrid(obj.grid, `${path}.grid`),
    spawn: vec2(obj.spawn, `${path}.spawn`),
    spawnFromOther: vec2(obj.spawnFromOther, `${path}.spawnFromOther`),
    ratSpawns: parseSpawns(obj.ratSpawns, `${path}.ratSpawns`),
  };
}

function parseCounter(value: unknown, path: string): CounterDef {
  const obj = record(value, path);
  return {
    x: num(obj.x, `${path}.x`, 0, 10000),
    y: num(obj.y, `${path}.y`, 0, 10000),
    width: num(obj.width, `${path}.width`, 1),
    height: num(obj.height, `${path}.height`, 1),
  };
}

function parseTavern(value: unknown, path: string): TavernRoomDef {
  const obj = record(value, path);
  return {
    ...parseRoomBase(obj, path),
    counter: parseCounter(obj.counter, `${path}.counter`),
    keeper: vec2(obj.keeper, `${path}.keeper`),
    keeperTalkPoint: vec2(obj.keeperTalkPoint, `${path}.keeperTalkPoint`),
    keeperMarkerOffsetY: num(obj.keeperMarkerOffsetY, `${path}.keeperMarkerOffsetY`, 0),
    door: vec2(obj.door, `${path}.door`),
    doorPoint: vec2(obj.doorPoint, `${path}.doorPoint`),
  };
}

function parseBasement(value: unknown, path: string): BasementRoomDef {
  const obj = record(value, path);
  const room = parseRoomBase(obj, path);
  if (room.ratSpawns.length === 0) fail(`${path}.ratSpawns`, 'at least one rat spawn is required');
  return {
    ...room,
    exit: vec2(obj.exit, `${path}.exit`),
    exitPoint: vec2(obj.exitPoint, `${path}.exitPoint`),
  };
}

function parseRooms(value: unknown): RoomsContent {
  const obj = record(value, 'rooms');
  return {
    tavern: parseTavern(obj.tavern, 'rooms.tavern'),
    basement: parseBasement(obj.basement, 'rooms.basement'),
  };
}

function parseArtSpec(value: unknown, path: string, defaultSheet: ArtSheet): ArtSpec {
  const obj = record(value, path);
  const sheet =
    obj.sheet === undefined ? defaultSheet : oneOf(obj.sheet, `${path}.sheet`, ART_SHEETS);
  const bounds = sheet === 'own' ? OWN_SHEET : KENNEY_SHEET;
  const spec: ArtSpec = {
    sheet,
    tile: tileRef(obj.tile, `${path}.tile`, bounds.cols, bounds.rows),
  };
  if (obj.tint !== undefined && obj.tint !== null && obj.tint !== '') {
    spec.tint = hexColor(obj.tint, `${path}.tint`);
    spec.tintAlpha = num(obj.tintAlpha, `${path}.tintAlpha`, 0, 1);
  }
  return spec;
}

function parseArt(value: unknown): ArtContent {
  const obj = record(value, 'art');
  const art = {} as ArtContent;
  for (const key of ROLE_KEYS) {
    art[key] = parseArtSpec(obj[key], `art.${key}`, defaultArtSheet(key));
  }
  return art;
}

function parseTexts(value: unknown): TextsContent {
  const obj = record(value, 'texts');
  const path = 'texts';
  const items = record(obj.items, `${path}.items`);
  const prompts = record(obj.prompts, `${path}.prompts`);
  const mobile = record(obj.mobile, `${path}.mobile`);
  const locations = record(obj.locations, `${path}.locations`);
  const objectives = record(obj.objectives, `${path}.objectives`);
  const select = record(obj.select, `${path}.select`);
  const attackKinds = record(select.attackKinds, `${path}.select.attackKinds`);
  const chars = record(obj.characters, `${path}.characters`);
  const characters = {} as TextsContent['characters'];
  for (const id of CHARACTER_IDS) {
    const entry = record(chars[id], `${path}.characters.${id}`);
    characters[id] = {
      name: str(entry.name, `${path}.characters.${id}.name`),
      tagline: str(entry.tagline, `${path}.characters.${id}.tagline`),
    };
  }
  const dialoguesRaw = record(obj.dialogues, `${path}.dialogues`);
  const dialogues = {} as TextsContent['dialogues'];
  for (const id of DIALOGUE_IDS) {
    const lines = dialoguesRaw[id];
    if (!Array.isArray(lines)) fail(`${path}.dialogues.${id}`, 'expected an array of lines');
    dialogues[id] = lines.map((line, index) => str(line, `${path}.dialogues.${id}[${index}]`));
  }
  return {
    hp: str(obj.hp, `${path}.hp`),
    hint: str(obj.hint, `${path}.hint`),
    defeat: str(obj.defeat, `${path}.defeat`),
    restart: str(obj.restart, `${path}.restart`),
    changeHero: str(obj.changeHero, `${path}.changeHero`),
    questComplete: str(obj.questComplete, `${path}.questComplete`),
    doorLocked: str(obj.doorLocked, `${path}.doorLocked`),
    keyReceived: str(obj.keyReceived, `${path}.keyReceived`),
    aleReceived: str(obj.aleReceived, `${path}.aleReceived`),
    items: {
      key: str(items.key, `${path}.items.key`),
      ale: str(items.ale, `${path}.items.ale`),
    },
    prompts: {
      talk: str(prompts.talk, `${path}.prompts.talk`),
      openDoor: str(prompts.openDoor, `${path}.prompts.openDoor`),
      exitBasement: str(prompts.exitBasement, `${path}.prompts.exitBasement`),
    },
    mobile: {
      move: str(mobile.move, `${path}.mobile.move`),
      attack: str(mobile.attack, `${path}.mobile.attack`),
      action: str(mobile.action, `${path}.mobile.action`),
      restart: str(mobile.restart, `${path}.mobile.restart`),
      heroes: str(mobile.heroes, `${path}.mobile.heroes`),
    },
    locations: {
      tavern: str(locations.tavern, `${path}.locations.tavern`),
      basement: str(locations.basement, `${path}.locations.basement`),
    },
    objectives: {
      talkToKeeper: str(objectives.talkToKeeper, `${path}.objectives.talkToKeeper`),
      goToBasement: str(objectives.goToBasement, `${path}.objectives.goToBasement`),
      ratsLeft: str(objectives.ratsLeft, `${path}.objectives.ratsLeft`),
      returnToKeeper: str(objectives.returnToKeeper, `${path}.objectives.returnToKeeper`),
      done: str(objectives.done, `${path}.objectives.done`),
    },
    select: {
      title: str(select.title, `${path}.select.title`),
      subtitle: str(select.subtitle, `${path}.select.subtitle`),
      hint: str(select.hint, `${path}.select.hint`),
      hp: str(select.hp, `${path}.select.hp`),
      damage: str(select.damage, `${path}.select.damage`),
      attackSpeed: str(select.attackSpeed, `${path}.select.attackSpeed`),
      attack: str(select.attack, `${path}.select.attack`),
      attackKinds: {
        melee: str(attackKinds.melee, `${path}.select.attackKinds.melee`),
        fireball: str(attackKinds.fireball, `${path}.select.attackKinds.fireball`),
      },
    },
    characters,
    speakerKeeper: str(obj.speakerKeeper, `${path}.speakerKeeper`),
    dialogueNext: str(obj.dialogueNext, `${path}.dialogueNext`),
    dialogues,
  };
}

/** Validates untrusted JSON (file import, hand edits, localStorage drafts) into full content. */
export function parseContent(raw: unknown): GameContent {
  const root = record(raw, '');
  if (root.version !== 1) fail('version', 'expected 1');
  return {
    version: 1,
    balance: parseBalance(root.balance),
    rooms: parseRooms(root.rooms),
    art: parseArt(root.art),
    texts: parseTexts(root.texts),
  };
}
