import { getContent, type AttackKind, type GameContent } from '../content';
import { CHARACTER_IDS, type CharacterId } from '../constants';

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
 * Resolves a hero's raw modifiers from the active content into concrete combat
 * numbers. Damage and cooldown are rounded to integers so HP stays whole.
 */
export function characterStats(
  id: CharacterId,
  content: GameContent = getContent(),
): CharacterStats {
  const spec = content.balance.characters[id];
  return {
    id,
    maxHp: spec.maxHp,
    damage: Math.round(content.balance.hero.attackDamage * spec.damageMultiplier),
    damageMultiplier: spec.damageMultiplier,
    cooldownMs: Math.round(content.balance.hero.attackCooldownMs / spec.attackSpeedMultiplier),
    attackKind: spec.attackKind,
    attackSpeedMultiplier: spec.attackSpeedMultiplier,
  };
}

/** Narrows untrusted scene data (e.g. after a restart) to a known hero id. */
export function isCharacterId(value: unknown): value is CharacterId {
  return typeof value === 'string' && (CHARACTER_IDS as readonly string[]).includes(value);
}
