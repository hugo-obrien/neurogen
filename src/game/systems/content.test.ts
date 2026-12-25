import { describe, expect, it } from 'vitest';
import { DEFAULT_CONTENT, KENNEY_SHEET, OWN_SHEET, ROLE_KEYS, type GameContent } from '../content';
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

  it('maps 14 roles to the Kenney sheet, fireball to the own sheet, and defaults missing sheets', () => {
    expect(ROLE_KEYS).toHaveLength(15);
    let kenney = 0;
    let own = 0;
    for (const key of ROLE_KEYS) {
      const spec = DEFAULT_CONTENT.art[key];
      const bounds = spec.sheet === 'own' ? OWN_SHEET : KENNEY_SHEET;
      expect(spec.tile.col).toBeGreaterThanOrEqual(0);
      expect(spec.tile.col).toBeLessThan(bounds.cols);
      expect(spec.tile.row).toBeGreaterThanOrEqual(0);
      expect(spec.tile.row).toBeLessThan(bounds.rows);
      if (spec.sheet === 'own') own++;
      else kenney++;
    }
    expect(kenney).toBe(14);
    expect(own).toBe(1);
    expect(DEFAULT_CONTENT.art.knight.sheet).toBe('kenney');
    expect(DEFAULT_CONTENT.art.fireball).toEqual({ sheet: 'own', tile: { col: 0, row: 0 } });
    expect(DEFAULT_CONTENT.art['tavern-wall'].tint).toBe('#c48b56');

    // Old drafts/JSON written before the per-role sheet field still parse.
    const legacy = cloneContent() as unknown as { art: Record<string, Record<string, unknown>> };
    delete legacy.art.knight.sheet;
    delete legacy.art.fireball.sheet;
    const parsedLegacy = parseContent(legacy);
    expect(parsedLegacy.art.knight.sheet).toBe('kenney');
    expect(parsedLegacy.art.fireball.sheet).toBe('own');
  });

  it('ships all dialogue lines, four hero names and mobile control labels', () => {
    expect(DEFAULT_CONTENT.texts.dialogues.offer).toHaveLength(2);
    expect(DEFAULT_CONTENT.texts.dialogues.reward).toHaveLength(2);
    expect(DEFAULT_CONTENT.texts.characters.wizard.name).toBe('Маг');
    expect(DEFAULT_CONTENT.texts.mobile.attack).toBe('Удар');
    expect(DEFAULT_CONTENT.texts.mobile.heroes).toBe('Герои');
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

  it('rejects unknown sheets, tiles outside the sheet, bad colors and invalid balance numbers', () => {
    const badSheet = cloneContent() as unknown as {
      art: Record<string, Record<string, unknown>>;
    };
    badSheet.art.knight.sheet = 'atlas';
    expect(() => parseContent(badSheet)).toThrow(/art\.knight\.sheet/);

    const badTile = cloneContent();
    badTile.art.knight.tile = { col: 12, row: 0 };
    expect(() => parseContent(badTile)).toThrow(/art\.knight\.tile\.col/);

    const badOwnTile = cloneContent();
    badOwnTile.art.fireball.tile = { col: 4, row: 0 };
    expect(() => parseContent(badOwnTile)).toThrow(/art\.fireball\.tile\.col/);

    // Switching a role to the own sheet tightens its tile bounds to 4x4.
    const knightOnOwn = cloneContent();
    knightOnOwn.art.knight.sheet = 'own';
    knightOnOwn.art.knight.tile = { col: 0, row: 8 };
    expect(() => parseContent(knightOnOwn)).toThrow(/art\.knight\.tile\.row/);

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

  it('accepts a valid edited draft with a changed sheet, tile, stat and text', () => {
    const edited = cloneContent();
    edited.art.knight.sheet = 'own';
    edited.art.knight.tile = { col: 0, row: 0 };
    edited.balance.hero.attackDamage = 40;
    edited.texts.hp = 'HP';
    edited.rooms.tavern.grid[2] = '#..#...........#';
    const parsed = parseContent(edited);
    expect(parsed.art.knight.sheet).toBe('own');
    expect(parsed.art.knight.tile).toEqual({ col: 0, row: 0 });
    expect(parsed.balance.hero.attackDamage).toBe(40);
    expect(parsed.texts.hp).toBe('HP');
    expect(parsed.rooms.tavern.grid[2]).toBe('#..#...........#');
  });
});
