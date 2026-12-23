/**
 * Pure health helpers shared by gameplay and UI.
 * No Phaser imports here, so the module is unit-testable in plain Node.
 */

export const HEALTH_COLORS = {
  high: 0x4fc36b,
  mid: 0xf0c04a,
  low: 0xe05252,
} as const;

/** Clamps current/max into the [0, 1] range; returns 0 when max is not positive. */
export function healthRatio(current: number, max: number): number {
  if (max <= 0) return 0;
  return Math.min(1, Math.max(0, current / max));
}

/** Fill color for a health bar: green above 50%, yellow 25–50%, red at or below 25%. */
export function healthBarColor(ratio: number): number {
  if (ratio > 0.5) return HEALTH_COLORS.high;
  if (ratio > 0.25) return HEALTH_COLORS.mid;
  return HEALTH_COLORS.low;
}
