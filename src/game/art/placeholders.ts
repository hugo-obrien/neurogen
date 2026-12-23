import type Phaser from 'phaser';
import { PIXEL_SCALE } from '../constants';

/**
 * Procedurally drawn placeholder textures ("programmer art").
 * Every sprite is authored in tiny logical pixels and scaled up with
 * PIXEL_SCALE, which keeps everything crisp and gives a pixel-art feel
 * until real CC0 / AI-generated sprites replace these keys.
 *
 * Texture keys produced here: floor, wall, shadow, knight, slime, slash.
 */

export const TEXTURES = {
  floor: 'floor',
  wall: 'wall',
  shadow: 'shadow',
  knight: 'knight',
  slime: 'slime',
  slash: 'slash',
} as const;

type Painter = (ctx: CanvasRenderingContext2D) => void;

function defineTexture(
  scene: Phaser.Scene,
  key: string,
  logicalWidth: number,
  logicalHeight: number,
  paint: Painter,
): void {
  if (scene.textures.exists(key)) return;

  const texture = scene.textures.createCanvas(
    key,
    logicalWidth * PIXEL_SCALE,
    logicalHeight * PIXEL_SCALE,
  );
  if (!texture) throw new Error(`Unable to create placeholder texture "${key}"`);

  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.scale(PIXEL_SCALE, PIXEL_SCALE);
  paint(ctx);
  ctx.restore();
  texture.refresh();
}

/** Fills a rectangle in logical pixels. */
function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function paintFloor(ctx: CanvasRenderingContext2D): void {
  px(ctx, 0, 0, 16, 16, '#3b465c');
  px(ctx, 0, 0, 16, 1, '#4c5a75');
  px(ctx, 0, 0, 1, 16, '#4c5a75');
  px(ctx, 0, 15, 16, 1, '#2c3547');
  px(ctx, 15, 0, 1, 16, '#2c3547');
  // Subtle stone chips so the floor does not look flat.
  px(ctx, 4, 5, 2, 1, '#45536c');
  px(ctx, 10, 9, 3, 1, '#45536c');
  px(ctx, 7, 12, 2, 1, '#333e52');
  px(ctx, 11, 3, 1, 1, '#4c5a75');
  px(ctx, 3, 10, 1, 2, '#333e52');
}

function paintWall(ctx: CanvasRenderingContext2D): void {
  // Top face (lighter bricks).
  px(ctx, 0, 0, 16, 7, '#6b7a94');
  px(ctx, 0, 0, 16, 1, '#8b9ab4');
  px(ctx, 5, 1, 1, 6, '#55637c');
  px(ctx, 11, 1, 1, 6, '#55637c');
  // Front face (darker bricks).
  px(ctx, 0, 7, 16, 17, '#3f4c63');
  px(ctx, 0, 7, 16, 1, '#7c8ca8');
  px(ctx, 0, 13, 16, 1, '#2a3345');
  px(ctx, 0, 19, 16, 1, '#2a3345');
  px(ctx, 5, 8, 1, 5, '#2a3345');
  px(ctx, 11, 8, 1, 5, '#2a3345');
  px(ctx, 2, 14, 1, 5, '#2a3345');
  px(ctx, 8, 14, 1, 5, '#2a3345');
  px(ctx, 14, 14, 1, 5, '#2a3345');
  // Highlights on a few bricks.
  px(ctx, 4, 8, 4, 1, '#4c5a75');
  px(ctx, 10, 14, 4, 1, '#4c5a75');
  px(ctx, 1, 20, 6, 1, '#4c5a75');
  px(ctx, 0, 23, 16, 1, '#1e2533');
}

function paintShadow(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(8, 3, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintKnight(ctx: CanvasRenderingContext2D): void {
  const c = {
    outline: '#141821',
    steel: '#c7d0dc',
    steelLight: '#eef3fa',
    steelDark: '#8e99aa',
    visor: '#0f1320',
    plume: '#e05252',
    plumeDark: '#b23a3a',
    tabard: '#3f6fd8',
    tabardLight: '#5b88e8',
    tabardDark: '#2c53a8',
    gold: '#f0c04a',
    leather: '#5a3d2b',
    leatherDark: '#2c1d14',
    cape: '#8f2f3d',
    blade: '#e8eef7',
    bladeShade: '#aab7c9',
    shield: '#2f5fc4',
    shieldLight: '#8fc4ff',
    shieldDark: '#24489a',
  };

  // Cape (behind the body).
  px(ctx, 5, 10, 2, 7, c.cape);
  px(ctx, 4, 16, 2, 3, c.cape);

  // Legs: greaves + boots.
  px(ctx, 6, 16, 3, 4, c.steelDark);
  px(ctx, 10, 16, 3, 4, c.steelDark);
  px(ctx, 6, 16, 1, 4, c.steel);
  px(ctx, 10, 16, 1, 4, c.steel);
  px(ctx, 5, 20, 4, 3, c.leather);
  px(ctx, 10, 20, 4, 3, c.leather);
  px(ctx, 5, 23, 4, 1, c.leatherDark);
  px(ctx, 10, 23, 4, 1, c.leatherDark);

  // Sword in the right hand (blade pointing up).
  px(ctx, 16, 1, 1, 1, '#ffffff');
  px(ctx, 15, 2, 2, 9, c.blade);
  px(ctx, 15, 2, 1, 9, '#ffffff');
  px(ctx, 16, 2, 1, 9, c.bladeShade);
  px(ctx, 14, 11, 4, 1, c.gold);
  px(ctx, 15, 12, 2, 2, c.leather);

  // Torso: blue tabard with gold emblem and belt.
  px(ctx, 6, 8, 8, 8, c.tabard);
  px(ctx, 6, 8, 1, 8, c.tabardDark);
  px(ctx, 13, 8, 1, 8, c.tabardDark);
  px(ctx, 7, 9, 6, 1, c.tabardLight);
  px(ctx, 9, 10, 2, 3, c.gold);
  px(ctx, 8, 11, 4, 1, c.gold);
  px(ctx, 6, 15, 8, 1, c.gold);

  // Pauldrons.
  px(ctx, 4, 8, 3, 3, c.steel);
  px(ctx, 5, 8, 2, 1, c.steelLight);
  px(ctx, 4, 11, 3, 1, c.steelDark);
  px(ctx, 13, 8, 3, 3, c.steel);
  px(ctx, 14, 8, 1, 1, c.steelLight);
  px(ctx, 13, 11, 3, 1, c.steelDark);

  // Right arm + glove.
  px(ctx, 14, 11, 2, 2, c.steel);
  px(ctx, 14, 13, 2, 1, c.leather);

  // Shield on the left arm.
  px(ctx, 1, 10, 6, 8, c.outline);
  px(ctx, 2, 11, 4, 6, c.shield);
  px(ctx, 2, 11, 3, 1, c.shieldLight);
  px(ctx, 3, 13, 2, 2, c.gold);
  px(ctx, 2, 16, 4, 1, c.shieldDark);

  // Helmet + flowing red plume.
  px(ctx, 7, 0, 4, 1, c.plume);
  px(ctx, 6, 1, 5, 1, c.plume);
  px(ctx, 5, 2, 3, 2, c.plumeDark);
  px(ctx, 7, 2, 5, 1, c.steelDark);
  px(ctx, 6, 3, 7, 4, c.steel);
  px(ctx, 7, 3, 3, 1, c.steelLight);
  px(ctx, 12, 3, 1, 4, c.steelDark);
  // Visor slit.
  px(ctx, 8, 5, 4, 1, c.visor);
  px(ctx, 8, 6, 4, 1, c.visor);
  // Lower rim.
  px(ctx, 6, 7, 7, 1, c.steelDark);
}

function paintSlime(ctx: CanvasRenderingContext2D): void {
  const body = '#4fc36b';
  const bodyDark = '#2f8f4e';
  const highlight = '#9be89a';
  const eye = '#10151f';

  px(ctx, 4, 1, 4, 1, body);
  px(ctx, 3, 2, 6, 1, body);
  px(ctx, 2, 3, 8, 1, body);
  px(ctx, 1, 4, 10, 4, body);
  px(ctx, 2, 8, 8, 1, bodyDark);
  px(ctx, 1, 7, 1, 1, bodyDark);
  px(ctx, 10, 7, 1, 1, bodyDark);
  // Highlight.
  px(ctx, 3, 3, 2, 2, highlight);
  // Eyes with a tiny glint.
  px(ctx, 4, 5, 1, 2, eye);
  px(ctx, 8, 5, 1, 2, eye);
  px(ctx, 4, 5, 1, 1, '#ffffff');
  px(ctx, 8, 5, 1, 1, '#ffffff');
}

function paintSlash(ctx: CanvasRenderingContext2D): void {
  const centerX = 4;
  const centerY = 24;
  const radius = 28;
  const spread = (58 * Math.PI) / 180;

  ctx.lineCap = 'round';

  // Soft outer glow.
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.35)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, -spread, spread);
  ctx.stroke();

  // Bright core of the swing.
  ctx.strokeStyle = '#fff6d8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, -spread * 0.92, spread * 0.92);
  ctx.stroke();
}

/** Creates all placeholder textures once per game (no-op if they already exist). */
export function createPlaceholderTextures(scene: Phaser.Scene): void {
  defineTexture(scene, TEXTURES.floor, 16, 16, paintFloor);
  defineTexture(scene, TEXTURES.wall, 16, 24, paintWall);
  defineTexture(scene, TEXTURES.shadow, 16, 6, paintShadow);
  defineTexture(scene, TEXTURES.knight, 18, 24, paintKnight);
  defineTexture(scene, TEXTURES.slime, 12, 9, paintSlime);
  defineTexture(scene, TEXTURES.slash, 48, 48, paintSlash);
}
