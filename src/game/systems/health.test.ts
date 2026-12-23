import { describe, expect, it } from 'vitest';
import { HEALTH_COLORS, healthBarColor, healthRatio } from './health';

describe('healthRatio', () => {
  it('returns 1 at full health', () => {
    expect(healthRatio(100, 100)).toBe(1);
  });

  it('returns a fraction for partial health', () => {
    expect(healthRatio(34, 68)).toBeCloseTo(0.5);
    expect(healthRatio(25, 100)).toBeCloseTo(0.25);
  });

  it('clamps negative health to 0', () => {
    expect(healthRatio(-10, 100)).toBe(0);
  });

  it('clamps health above max to 1', () => {
    expect(healthRatio(150, 100)).toBe(1);
  });

  it('returns 0 when max is zero or negative', () => {
    expect(healthRatio(10, 0)).toBe(0);
    expect(healthRatio(10, -5)).toBe(0);
  });
});

describe('healthBarColor', () => {
  it('is green above 50%', () => {
    expect(healthBarColor(1)).toBe(HEALTH_COLORS.high);
    expect(healthBarColor(0.51)).toBe(HEALTH_COLORS.high);
  });

  it('is yellow from 25% to 50% inclusive', () => {
    expect(healthBarColor(0.5)).toBe(HEALTH_COLORS.mid);
    expect(healthBarColor(0.26)).toBe(HEALTH_COLORS.mid);
  });

  it('is red at or below 25%', () => {
    expect(healthBarColor(0.25)).toBe(HEALTH_COLORS.low);
    expect(healthBarColor(0)).toBe(HEALTH_COLORS.low);
  });
});
