import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS, KNIGHT, RAT } from '../constants';
import { characterStats, isCharacterId } from './characters';

describe('characterStats', () => {
  it('gives the knight sword-and-shield stats with the base damage and cooldown', () => {
    expect(characterStats('knight')).toEqual({
      id: 'knight',
      maxHp: 100,
      damage: 34,
      damageMultiplier: 1,
      cooldownMs: 320,
      attackKind: 'melee',
      attackSpeedMultiplier: 1,
    });
  });

  it('gives the greatsword knight 75 HP and 1.5x rounded damage at the base speed', () => {
    expect(characterStats('greatsword')).toEqual({
      id: 'greatsword',
      maxHp: 75,
      damage: 51,
      damageMultiplier: 1.5,
      cooldownMs: 320,
      attackKind: 'melee',
      attackSpeedMultiplier: 1,
    });
  });

  it('gives the rogue 65 HP, 0.75x rounded damage and twice the attack speed', () => {
    expect(characterStats('rogue')).toEqual({
      id: 'rogue',
      maxHp: 65,
      damage: 26,
      damageMultiplier: 0.75,
      cooldownMs: 160,
      attackKind: 'melee',
      attackSpeedMultiplier: 2,
    });
  });

  it('gives the wizard 50 HP, 1.25x rounded damage and a fireball attack', () => {
    expect(characterStats('wizard')).toEqual({
      id: 'wizard',
      maxHp: 50,
      damage: 43,
      damageMultiplier: 1.25,
      cooldownMs: 320,
      attackKind: 'fireball',
      attackSpeedMultiplier: 1,
    });
  });

  it('derives damage and cooldown from the shared base constants', () => {
    expect(characterStats('greatsword').damage).toBe(Math.round(KNIGHT.attackDamage * 1.5));
    expect(characterStats('rogue').cooldownMs).toBe(KNIGHT.attackCooldownMs / 2);
    // Rats survive: knight/greatsword/wizard kill in 2 hits, rogue in 3 faster hits.
    expect(Math.ceil(RAT.maxHp / characterStats('knight').damage)).toBe(2);
    expect(Math.ceil(RAT.maxHp / characterStats('greatsword').damage)).toBe(2);
    expect(Math.ceil(RAT.maxHp / characterStats('rogue').damage)).toBe(3);
    expect(Math.ceil(RAT.maxHp / characterStats('wizard').damage)).toBe(2);
  });
});

describe('isCharacterId', () => {
  it('accepts every hero in the display order', () => {
    expect(CHARACTER_IDS).toEqual(['knight', 'greatsword', 'rogue', 'wizard']);
    for (const id of CHARACTER_IDS) expect(isCharacterId(id)).toBe(true);
  });

  it('rejects unknown, empty and non-string values', () => {
    for (const value of ['slime', '', 'Knight', null, undefined, 0, 3, {}, []]) {
      expect(isCharacterId(value)).toBe(false);
    }
  });
});
