import type Phaser from 'phaser';
import { PIXEL_SCALE } from '../constants';
import { ART_KEYS, type ArtContent, type ArtKey, type ArtSpec } from '../content/types';

/** Relative URL, so the built game also works when hosted from a sub-path. */
export const SHEET_KEY = 'kenney-tiles';
export const SHEET_URL = 'assets/vendor/kenney-tiny-dungeon/tilemap_packed.png';
export const SHEET_COLS = 12;
export const SHEET_ROWS = 11;
const SHEET_TILE = 16;

/** How a role's texture is assembled from its 16x16 source tile. */
export type ArtRule = 'tile' | 'character' | 'wall' | 'counter' | 'fireball';

export const ART_RULES: Record<ArtKey, ArtRule> = {
  floor: 'tile',
  wall: 'wall',
  'tavern-floor': 'tile',
  'tavern-wall': 'wall',
  knight: 'character',
  greatsword: 'character',
  rogue: 'character',
  wizard: 'character',
  keeper: 'character',
  rat: 'tile',
  fireball: 'fireball',
  'bar-counter': 'counter',
  'door-closed': 'tile',
  'door-open': 'tile',
  'stairs-up': 'tile',
};

const FIREBALL_CROP = { x: 4, y: 1, width: 10, height: 11 } as const;
/** Background colors of the fireball source tile that become transparent. */
const FIREBALL_BG = [
  [0x52, 0x60, 0x7c],
  [0x8b, 0x9b, 0xb4],
  [0xc0, 0xcb, 0xdc],
] as const;

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Canvas sized in logical pixels but rendered at PIXEL_SCALE with nearest-neighbour sampling. */
function scaledContext(logicalWidth: number, logicalHeight: number): CanvasRenderingContext2D {
  const canvas = makeCanvas(logicalWidth * PIXEL_SCALE, logicalHeight * PIXEL_SCALE);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.imageSmoothingEnabled = false;
  ctx.scale(PIXEL_SCALE, PIXEL_SCALE);
  return ctx;
}

function paintFireball(
  ctx: CanvasRenderingContext2D,
  sheet: CanvasImageSource,
  sx: number,
  sy: number,
): void {
  const keyed = makeCanvas(FIREBALL_CROP.width, FIREBALL_CROP.height);
  const keyCtx = keyed.getContext('2d');
  if (!keyCtx) throw new Error('2D canvas is not available');
  keyCtx.imageSmoothingEnabled = false;
  keyCtx.drawImage(
    sheet,
    sx + FIREBALL_CROP.x,
    sy + FIREBALL_CROP.y,
    FIREBALL_CROP.width,
    FIREBALL_CROP.height,
    0,
    0,
    FIREBALL_CROP.width,
    FIREBALL_CROP.height,
  );
  const image = keyCtx.getImageData(0, 0, FIREBALL_CROP.width, FIREBALL_CROP.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const r = image.data[i];
    const g = image.data[i + 1];
    const b = image.data[i + 2];
    const isBackground = FIREBALL_BG.some(([br, bg, bb]) => r === br && g === bg && b === bb);
    if (isBackground) image.data[i + 3] = 0;
  }
  keyCtx.putImageData(image, 0, 0);
  ctx.drawImage(keyed, 0, 0, FIREBALL_CROP.width, FIREBALL_CROP.height);
}

/**
 * Builds the final screen-size canvas for one art role from the source tilesheet.
 * Mirrors the rules documented in `docs/assets.md` (character padding, wall overhang,
 * five-tile counter, transparent fireball crop).
 */
export function buildRoleCanvas(
  sheet: CanvasImageSource,
  rule: ArtRule,
  spec: ArtSpec,
): HTMLCanvasElement {
  const sx = spec.tile.col * SHEET_TILE;
  const sy = spec.tile.row * SHEET_TILE;

  let ctx: CanvasRenderingContext2D;
  switch (rule) {
    case 'tile':
      ctx = scaledContext(16, 16);
      ctx.drawImage(sheet, sx, sy, SHEET_TILE, SHEET_TILE, 0, 0, 16, 16);
      break;
    case 'character':
      ctx = scaledContext(18, 24);
      ctx.drawImage(sheet, sx, sy, SHEET_TILE, SHEET_TILE, 1, 8, 16, 16);
      break;
    case 'wall':
      ctx = scaledContext(16, 24);
      // Top 8 logical rows repeat the bottom half of the tile so stacked brick courses line up.
      ctx.drawImage(sheet, sx, sy + 8, 16, 8, 0, 0, 16, 8);
      ctx.drawImage(sheet, sx, sy, 16, 16, 0, 8, 16, 16);
      break;
    case 'counter':
      ctx = scaledContext(80, 16);
      for (let i = 0; i < 5; i++) {
        ctx.drawImage(sheet, sx, sy, SHEET_TILE, SHEET_TILE, i * 16, 0, 16, 16);
      }
      break;
    case 'fireball':
      ctx = scaledContext(FIREBALL_CROP.width, FIREBALL_CROP.height);
      paintFireball(ctx, sheet, sx, sy);
      break;
  }

  const canvas = ctx.canvas;
  if (spec.tint && spec.tintAlpha) {
    const out = canvas.getContext('2d');
    if (!out) throw new Error('2D canvas is not available');
    out.save();
    out.globalCompositeOperation = 'source-atop';
    out.globalAlpha = spec.tintAlpha;
    out.fillStyle = spec.tint;
    out.fillRect(0, 0, canvas.width, canvas.height);
    out.restore();
  }
  return canvas;
}

/** Creates (or replaces) the 15 role textures on a Phaser scene from the tilesheet. */
export function createArtTextures(scene: Phaser.Scene, art: ArtContent): void {
  const source = scene.textures.get(SHEET_KEY).getSourceImage() as CanvasImageSource;
  for (const key of ART_KEYS) {
    const canvas = buildRoleCanvas(source, ART_RULES[key], art[key]);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texture = scene.textures.createCanvas(key, canvas.width, canvas.height);
    if (!texture) throw new Error(`Unable to create art texture "${key}"`);
    const ctx = texture.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, 0, 0);
    texture.refresh();
  }
}

/** Loads the tilesheet for the dev editor previews. */
export function loadTileSheet(url = SHEET_URL): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load tilesheet: ${url}`));
    image.src = url;
  });
}
