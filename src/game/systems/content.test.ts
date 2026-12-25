import { describe, expect, it } from 'vitest';
import { DEFAULT_CONTENT, KENNEY_ART_KEYS, ROLE_KEYS, type GameContent } from '../content';
import { parseContent } from './content';

function cloneContent(): GameContent {
  return structuredClone(DEFAULT_CONTENT);
}

describe('shipped game.json', () => {
  it('parses and round-trips through parseContent', () => {
    expect(parseContent(cloneContent())).toEqual(DEFAULT_CONTENT);
  });

  it('keeps the tuned balance defaults', () => {
    const { balance } = DEFAULT_CONTENT;
    expect(balance.hero.speed).toBe(250);
    expect(balance.hero.attackDamage).toBe(34);
    expect(balance.hero.attackCooldownMs).toBe(320);
    expect(balance.characters.rogue.attackSpeedMultiplier).toBe(2);
    expect(balance.characters.wizard.attackKind).toBe('fireball');
    expect(balance.rat.maxHp).toBe(68);
    expect(balance.rat.contactDamage).toBe(15);
    expect(balance.fireball.lifetimeMs).toBe(1200);
  });

  it('describes both rooms as 11x16 grids with 126 floor cells and editable points', () => {
    for (const room of [DEFAULT_CONTENT.rooms.tavern, DEFAULT_CONTENT.rooms.basement]) {
      expect(room.grid).toHaveLength(11);
      expect(room.grid.every((row) => row.length === 16)).toBe(true);
      expect(
        room.grid
          .join('')
          .split('')
          .filter((c) => c === '.').length,
      ).toBe(126);
    }
    expect(DEFAULT_CONTENT.rooms.basement.ratSpawns).toHaveLength(3);
    expect(DEFAULT_CONTENT.rooms.tavern.counter).toEqual({
      x: 784,
      y: 266,
      width: 240,
      height: 48,
    });
  });

  it('maps 14 Kenney roles to the 12x11 sheet and fireball to the 4x4 own sheet', () => {
    expect(ROLE_KEYS).toHaveLength(15);
    expect(KENNEY_ART_KEYS).toHaveLength(14);
    expect(ROLE_KEYS).toContain('fireball');
    expect(KENNEY_ART_KEYS).not.toContain('fireball');
    for (const key of KENNEY_ART_KEYS) {
      const { tile } = DEFAULT_CONTENT.art[key];
      expect(tile.col).toBeGreaterThanOrEqual(0);
      expect(tile.col).toBeLessThan(12);
      expect(tile.row).toBeGreaterThanOrEqual(0);
      expect(tile.row).toBeLessThan(11);
    }
    expect(DEFAULT_CONTENT.art.fireball).toEqual({ tile: { col: 0, row: 0 } });
    expect(DEFAULT_CONTENT.art['tavern-wall'].tint).toBe('#c48b56');
  });

  it('ships all dialogue lines and four hero names', () => {
    expect(DEFAULT_CONTENT.texts.dialogues.offer).toHaveLength(2);
    expect(DEFAULT_CONTENT.texts.dialogues.reward).toHaveLength(2);
    expect(DEFAULT_CONTENT.texts.characters.wizard.name).toBe('Маг');
  });
});

describe('parseContent validation', () => {
  it('rejects unknown versions and malformed rooms', () => {
    const badVersion = cloneContent() as unknown as Record<string, unknown>;
    badVersion.version = 2;
    expect(() => parseContent(badVersion)).toThrow(/version/);

    const badGrid = cloneContent();
    badGrid.rooms.tavern.grid[0] = '###';
    expect(() => parseContent(badGrid)).toThrow(/rooms\.tavern\.grid\[0\]/);

    const badCell = cloneContent();
    badCell.rooms.basement.grid[1] = '#.............x#';
    expect(() => parseContent(badCell)).toThrow(/rooms\.basement\.grid\[1\]/);

    const noRats = cloneContent();
    noRats.rooms.basement.ratSpawns = [];
    expect(() => parseContent(noRats)).toThrow(/ratSpawns/);
  });

  it('rejects tiles outside the sheet, bad colors and invalid balance numbers', () => {
    const badTile = cloneContent();
    badTile.art.knight.tile = { col: 12, row: 0 };
    expect(() => parseContent(badTile)).toThrow(/art\.knight\.tile\.col/);

    const badOwnTile = cloneContent();
    badOwnTile.art.fireball.tile = { col: 4, row: 0 };
    expect(() => parseContent(badOwnTile)).toThrow(/art\.fireball\.tile\.col/);

    const badTint = cloneContent();
    badTint.art['tavern-wall'].tint = 'orange';
    expect(() => parseContent(badTint)).toThrow(/art\.tavern-wall\.tint/);

    const badAlpha = cloneContent();
    badAlpha.art['tavern-wall'].tintAlpha = 1.5;
    expect(() => parseContent(badAlpha)).toThrow(/tintAlpha/);

    const badHp = cloneContent();
    badHp.balance.characters.knight.maxHp = 0;
    expect(() => parseContent(badHp)).toThrow(/balance\.characters\.knight\.maxHp/);

    const badKind = cloneContent();
    (badKind.balance.characters.knight as unknown as Record<string, unknown>).attackKind = 'bow';
    expect(() => parseContent(badKind)).toThrow(/attackKind/);
  });

  it('rejects missing or non-string texts', () => {
    const badText = cloneContent() as unknown as { texts: Record<string, unknown> };
    badText.texts.hint = 42;
    expect(() => parseContent(badText)).toThrow(/texts\.hint/);

    const badDialogue = cloneContent();
    (badDialogue.texts.dialogues as unknown as Record<string, unknown>).offer = 'hello';
    expect(() => parseContent(badDialogue)).toThrow(/dialogues\.offer/);
  });

  it('accepts a valid edited draft with a changed tile, stat and text', () => {
    const edited = cloneContent();
    edited.art.knight.tile = { col: 3, row: 9 };
    edited.balance.hero.attackDamage = 40;
    edited.texts.hp = 'HP';
    edited.rooms.tavern.grid[2] = '#..#...........#';
    const parsed = parseContent(edited);
    expect(parsed.art.knight.tile).toEqual({ col: 3, row: 9 });
    expect(parsed.balance.hero.attackDamage).toBe(40);
    expect(parsed.texts.hp).toBe('HP');
    expect(parsed.rooms.tavern.grid[2]).toBe('#..#...........#');
  });
});
