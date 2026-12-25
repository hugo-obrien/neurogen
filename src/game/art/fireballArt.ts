import { PIXEL_SCALE } from '../constants';

/** Logical size of the own-art fireball texture (drawn at PIXEL_SCALE). */
export const FIREBALL_TILE_SIZE = 16;

interface PaletteLayer {
  minIntensity: number;
  color: string;
}

/** Outer dark rim → red → orange → amber → yellow → white-hot core. */
const PALETTE: readonly PaletteLayer[] = [
  { minIntensity: 0.25, color: '#7a1f14' },
  { minIntensity: 0.95, color: '#c2410c' },
  { minIntensity: 1.75, color: '#f06a1c' },
  { minIntensity: 2.55, color: '#ffb03a' },
  { minIntensity: 3.45, color: '#ffd166' },
  { minIntensity: 4.25, color: '#fff6d8' },
];

const HEAD = { x: 10.8, y: 7.8 };
const HEAD_RADIUS = 5;

/**
 * Flame intensity at a logical pixel center: a round head on the right and a
 * wavy tapering tail to the left. The sprite is rotated by flight direction in
 * the scene, so "right" is the forward direction here.
 */
function flameIntensity(x: number, y: number): number {
  const head = HEAD_RADIUS - Math.hypot(x - HEAD.x, y - HEAD.y);

  let tail = -Infinity;
  if (x >= 0.5 && x <= 9.5) {
    // t = 0 at the tail tip, 1 where the tail meets the head.
    const t = (x - 0.5) / 9;
    const halfHeight = 2.4 * Math.sqrt(t);
    const wave = Math.sin((9 - x) * 0.85) * 1.05 * (1 - t);
    const boost = Math.max(0, x - 5) * 0.28;
    tail = halfHeight - Math.abs(y - (8 + wave)) + boost;
  }

  return Math.max(head, tail);
}

/**
 * Draws the fireball as a crisp 16×16 pixel-art tile and scales it ×3 with
 * nearest-neighbour sampling: bright head, white core and a flame tail.
 */
export function buildFireballCanvas(): HTMLCanvasElement {
  const logical = document.createElement('canvas');
  logical.width = FIREBALL_TILE_SIZE;
  logical.height = FIREBALL_TILE_SIZE;
  const pixelCtx = logical.getContext('2d');
  if (!pixelCtx) throw new Error('2D canvas is not available');

  for (let py = 0; py < FIREBALL_TILE_SIZE; py++) {
    for (let px = 0; px < FIREBALL_TILE_SIZE; px++) {
      const value = flameIntensity(px + 0.5, py + 0.5);
      if (value < PALETTE[0].minIntensity) continue;
      let color = PALETTE[0].color;
      for (const layer of PALETTE) {
        if (value >= layer.minIntensity) color = layer.color;
      }
      pixelCtx.fillStyle = color;
      pixelCtx.fillRect(px, py, 1, 1);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = FIREBALL_TILE_SIZE * PIXEL_SCALE;
  canvas.height = FIREBALL_TILE_SIZE * PIXEL_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(logical, 0, 0, canvas.width, canvas.height);
  return canvas;
}
