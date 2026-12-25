import { CHARACTER_IDS, CHARACTERS, KNIGHT, type CharacterId } from '../constants';

export type AttackKind = 'melee' | 'fireball';

export interface CharacterStats {
  id: CharacterId;
  maxHp: number;
  damage: number;
  damageMultiplier: number;
  cooldownMs: number;
  attackKind: AttackKind;
  attackSpeedMultiplier: number;
}

/**
 * Resolves a hero's raw modifiers from `constants.ts` into concrete combat
 * numbers. Damage and cooldown are rounded to integers so HP stays whole.
 */
export function characterStats(id: CharacterId): CharacterStats {
  const spec = CHARACTERS[id];
  return {
    id,
    maxHp: spec.maxHp,
    damage: Math.round(KNIGHT.attackDamage * spec.damageMultiplier),
    damageMultiplier: spec.damageMultiplier,
    cooldownMs: Math.round(KNIGHT.attackCooldownMs / spec.attackSpeedMultiplier),
    attackKind: spec.attackKind,
    attackSpeedMultiplier: spec.attackSpeedMultiplier,
  };
}

/** Narrows untrusted scene data (e.g. after a restart) to a known hero id. */
export function isCharacterId(value: unknown): value is CharacterId {
  return typeof value === 'string' && (CHARACTER_IDS as readonly string[]).includes(value);
}
