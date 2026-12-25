/**
 * Pure combat / vector helpers. No Phaser imports here, so the module is
 * unit-testable in plain Node (see combat.test.ts).
 */

export interface Vec2 {
  x: number;
  y: number;
}

/** Returns a unit vector in the same direction, or (0, 0) for a zero vector. */
export function normalize(x: number, y: number): Vec2 {
  const length = Math.hypot(x, y);
  if (length === 0) return { x: 0, y: 0 };
  return { x: x / length, y: y / length };
}

/** Unit vector from `from` to `to`, or (0, 0) when the points coincide. */
export function directionTo(from: Vec2, to: Vec2): Vec2 {
  return normalize(to.x - from.x, to.y - from.y);
}

/**
 * True when `target` lies inside a melee sector ("arc") with the given
 * origin, facing direction, radius and half-angle (radians).
 */
export function isInMeleeArc(
  origin: Vec2,
  facing: Vec2,
  target: Vec2,
  range: number,
  halfAngleRad: number,
): boolean {
  if (range <= 0) return false;

  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const distanceSq = dx * dx + dy * dy;
  if (distanceSq > range * range) return false;
  // A target right on top of the attacker is always hit.
  if (distanceSq === 0) return true;

  const forward = normalize(facing.x, facing.y);
  if (forward.x === 0 && forward.y === 0) return false;

  const distance = Math.sqrt(distanceSq);
  const cosine = (dx * forward.x + dy * forward.y) / distance;
  // Small epsilon guards against floating-point error on the cone border.
  return cosine >= Math.cos(halfAngleRad) - 1e-9;
}

/** Closest candidate within `radius` of `origin` (ties keep the first one), or null. */
export function nearestWithin<T extends Vec2>(
  origin: Vec2,
  candidates: readonly T[],
  radius: number,
): T | null {
  const maxSq = radius * radius;
  let nearest: T | null = null;
  let bestSq = Infinity;
  for (const candidate of candidates) {
    const dx = candidate.x - origin.x;
    const dy = candidate.y - origin.y;
    const distanceSq = dx * dx + dy * dy;
    if (distanceSq <= maxSq && distanceSq < bestSq) {
      bestSq = distanceSq;
      nearest = candidate;
    }
  }
  return nearest;
}
