import type Phaser from 'phaser';
import { PIXEL_SCALE } from '../constants';
import {
  KENNEY_SHEET,
  OWN_ART_KEYS,
  OWN_SHEET,
  ROLE_KEYS,
  type ArtContent,
  type ArtKey,
  type ArtSpec,
} from '../content/types';

/** Relative URLs, so the built game also works when hosted from a sub-path. */
export const SHEET_KEY = 'kenney-tiles';
export const SHEET_URL = 'assets/vendor/kenney-tiny-dungeon/tilemap_packed.png';
export const OWN_SHEET_KEY = 'own-tiles';
export const OWN_SHEET_URL = 'assets/art/own-tiles.png';
const SHEET_TILE = 16;

export type ArtSheet = 'kenney' | 'own';

export interface SheetDef {
  key: string;
  url: string;
  cols: number;
  rows: number;
}

/** Both source tilesheets; `kenney` is CC0, `own` is the project's own art. */
export const SHEETS: Record<ArtSheet, SheetDef> = {
  kenney: { key: SHEET_KEY, url: SHEET_URL, cols: KENNEY_SHEET.cols, rows: KENNEY_SHEET.rows },
  own: { key: OWN_SHEET_KEY, url: OWN_SHEET_URL, cols: OWN_SHEET.cols, rows: OWN_SHEET.rows },
};

/** Which tilesheet a role's tile coordinates refer to. */
export function artSheetFor(role: ArtKey): ArtSheet {
  return (OWN_ART_KEYS as readonly string[]).includes(role) ? 'own' : 'kenney';
}

/** How a role's texture is assembled from its 16x16 source tile. */
export type ArtRule = 'tile' | 'character' | 'wall' | 'counter';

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
  fireball: 'tile',
  'bar-counter': 'counter',
  'door-closed': 'tile',
  'door-open': 'tile',
  'stairs-up': 'tile',
};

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

/**
 * Builds the final screen-size canvas for one art role from its source
 * tilesheet. Mirrors the rules documented in `docs/assets.md` (character
 * padding, wall overhang, five-tile counter).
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

function defineRoleTexture(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, canvas.width, canvas.height);
  if (!texture) throw new Error(`Unable to create art texture "${key}"`);
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, 0, 0);
  texture.refresh();
}

/**
 * Creates (or replaces) all 15 role textures on a Phaser scene: 14 roles from
 * the Kenney tilesheet and the fireball from the project's own tilesheet, each
 * placed by `content.art`.
 */
export function createArtTextures(scene: Phaser.Scene, art: ArtContent): void {
  const sources: Record<ArtSheet, CanvasImageSource> = {
    kenney: scene.textures.get(SHEETS.kenney.key).getSourceImage() as CanvasImageSource,
    own: scene.textures.get(SHEETS.own.key).getSourceImage() as CanvasImageSource,
  };
  for (const key of ROLE_KEYS) {
    const sheet = artSheetFor(key);
    defineRoleTexture(scene, key, buildRoleCanvas(sources[sheet], ART_RULES[key], art[key]));
  }
}

/** Loads one tilesheet image for the dev editor previews. */
export function loadTileSheet(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load tilesheet: ${url}`));
    image.src = url;
  });
}

/** Loads both tilesheets (Kenney + own) for the dev editor. */
export async function loadTileSheets(): Promise<Record<ArtSheet, HTMLImageElement>> {
  const [kenney, own] = await Promise.all([
    loadTileSheet(SHEETS.kenney.url),
    loadTileSheet(SHEETS.own.url),
  ]);
  return { kenney, own };
}
