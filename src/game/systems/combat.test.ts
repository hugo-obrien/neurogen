import { describe, expect, it } from 'vitest';
import { directionTo, isInMeleeArc, nearestWithin, normalize } from './combat';

const DEG = Math.PI / 180;

describe('normalize', () => {
  it('returns a unit vector for a non-zero input', () => {
    const v = normalize(3, 4);
    expect(v.x).toBeCloseTo(0.6);
    expect(v.y).toBeCloseTo(0.8);
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(1);
  });

  it('returns zero vector for zero input', () => {
    expect(normalize(0, 0)).toEqual({ x: 0, y: 0 });
  });
});

describe('directionTo', () => {
  it('points from origin to target', () => {
    expect(directionTo({ x: 10, y: 10 }, { x: 10 - 5, y: 10 })).toEqual({ x: -1, y: 0 });
  });

  it('returns zero vector when points coincide', () => {
    expect(directionTo({ x: 1, y: 1 }, { x: 1, y: 1 })).toEqual({ x: 0, y: 0 });
  });
});

describe('isInMeleeArc', () => {
  const origin = { x: 0, y: 0 };
  const facing = { x: 1, y: 0 }; // looking right
  const range = 100;
  const halfAngle = 60 * DEG;

  it('hits a target straight ahead within range', () => {
    expect(isInMeleeArc(origin, facing, { x: 80, y: 0 }, range, halfAngle)).toBe(true);
  });

  it('hits a target inside the cone border', () => {
    const target = { x: 50 * Math.cos(60 * DEG), y: 50 * Math.sin(60 * DEG) };
    expect(isInMeleeArc(origin, facing, target, range, halfAngle)).toBe(true);
  });

  it('misses a target outside the cone', () => {
    const target = { x: 50 * Math.cos(75 * DEG), y: 50 * Math.sin(75 * DEG) };
    expect(isInMeleeArc(origin, facing, target, range, halfAngle)).toBe(false);
  });

  it('misses a target behind the attacker', () => {
    expect(isInMeleeArc(origin, facing, { x: -10, y: 0 }, range, halfAngle)).toBe(false);
  });

  it('misses a target beyond range', () => {
    expect(isInMeleeArc(origin, facing, { x: 101, y: 0 }, range, halfAngle)).toBe(false);
  });

  it('hits a target standing on the attacker', () => {
    expect(isInMeleeArc(origin, facing, { x: 0, y: 0 }, range, halfAngle)).toBe(true);
  });

  it('never hits when facing is a zero vector', () => {
    expect(isInMeleeArc(origin, { x: 0, y: 0 }, { x: 10, y: 0 }, range, halfAngle)).toBe(false);
  });

  it('handles diagonal facing correctly', () => {
    const diagonal = normalize(1, 1);
    expect(isInMeleeArc(origin, diagonal, { x: 30, y: 30 }, range, halfAngle)).toBe(true);
    expect(isInMeleeArc(origin, diagonal, { x: -30, y: -30 }, range, halfAngle)).toBe(false);
  });

  it('returns false for a non-positive range', () => {
    expect(isInMeleeArc(origin, facing, { x: 1, y: 0 }, 0, halfAngle)).toBe(false);
  });
});

describe('nearestWithin', () => {
  const origin = { x: 0, y: 0 };

  it('returns the closest candidate inside the radius', () => {
    const near = { x: 3, y: 4, id: 'near' };
    const far = { x: 10, y: 0, id: 'far' };
    expect(nearestWithin(origin, [far, near], 20)).toBe(near);
  });

  it('prefers the first candidate on a tie', () => {
    const first = { x: 5, y: 0, id: 'first' };
    const second = { x: 0, y: 5, id: 'second' };
    expect(nearestWithin(origin, [first, second], 10)).toBe(first);
  });

  it('includes a candidate exactly on the radius', () => {
    const edge = { x: 3, y: 4, id: 'edge' };
    expect(nearestWithin(origin, [edge], 5)).toBe(edge);
  });

  it('returns null when nothing is in range or the list is empty', () => {
    expect(nearestWithin(origin, [{ x: 3, y: 4 }], 4.9)).toBeNull();
    expect(nearestWithin(origin, [], 10)).toBeNull();
    expect(nearestWithin(origin, [{ x: 1, y: 0 }], 0)).toBeNull();
  });
});
