import type Phaser from 'phaser';
import { PIXEL_SCALE } from '../constants';

/**
 * Texture keys used by the game. The 15 sprites derived from Kenney Tiny Dungeon
 * (CC0) are loaded from `public/assets/art/<key>.png` by `PreloadScene`; the
 * shadow, slash effect and HUD icons are small own-art canvases created here.
 */
export const TEXTURES = {
  floor: 'floor',
  wall: 'wall',
  tavernFloor: 'tavern-floor',
  tavernWall: 'tavern-wall',
  shadow: 'shadow',
  knight: 'knight',
  greatsword: 'greatsword',
  rogue: 'rogue',
  wizard: 'wizard',
  fireball: 'fireball',
  rat: 'rat',
  keeper: 'keeper',
  barCounter: 'bar-counter',
  doorClosed: 'door-closed',
  doorOpen: 'door-open',
  stairsUp: 'stairs-up',
  slash: 'slash',
  keyIcon: 'key-icon',
  mugIcon: 'mug-icon',
} as const;

/** Relative base URL, so the built game also works when hosted from a sub-path. */
export const ART_BASE = 'assets/art/';

/** CC0-derived textures; each file name equals its texture key. */
export const CC0_TEXTURES = [
  TEXTURES.floor,
  TEXTURES.wall,
  TEXTURES.tavernFloor,
  TEXTURES.tavernWall,
  TEXTURES.knight,
  TEXTURES.greatsword,
  TEXTURES.rogue,
  TEXTURES.wizard,
  TEXTURES.fireball,
  TEXTURES.rat,
  TEXTURES.keeper,
  TEXTURES.barCounter,
  TEXTURES.doorClosed,
  TEXTURES.doorOpen,
  TEXTURES.stairsUp,
] as const;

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
  if (!texture) throw new Error(`Unable to create effect texture "${key}"`);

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

function paintShadow(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(8, 3, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintKeyIcon(ctx: CanvasRenderingContext2D): void {
  const gold = '#f0c04a';
  const goldLight = '#ffe08a';
  const goldDark = '#a87a24';

  // Ring with a hole.
  px(ctx, 1, 2, 4, 1, gold);
  px(ctx, 1, 5, 4, 1, gold);
  px(ctx, 1, 3, 1, 2, gold);
  px(ctx, 4, 3, 1, 2, gold);
  px(ctx, 2, 3, 2, 2, '#0b0e14');
  px(ctx, 1, 2, 2, 1, goldLight);
  // Shaft and teeth.
  px(ctx, 5, 3, 6, 2, gold);
  px(ctx, 5, 3, 6, 1, goldLight);
  px(ctx, 10, 5, 1, 2, gold);
  px(ctx, 8, 5, 1, 1, gold);
  px(ctx, 4, 4, 1, 1, goldDark);
}

function paintMugIcon(ctx: CanvasRenderingContext2D): void {
  const glass = '#c7d0dc';
  const glassDark = '#8e99aa';
  const beer = '#e8a52c';
  const beerLight = '#ffd166';
  const foam = '#fff3d6';
  const foamShade = '#e6d3ad';

  // Handle.
  px(ctx, 8, 4, 1, 4, glassDark);
  px(ctx, 9, 5, 1, 2, glass);
  // Glass body and foam head.
  px(ctx, 1, 2, 7, 8, glass);
  px(ctx, 0, 1, 3, 1, foam);
  px(ctx, 5, 1, 3, 1, foam);
  px(ctx, 1, 2, 7, 1, foam);
  px(ctx, 2, 3, 6, 1, foamShade);
  // Beer with a highlight.
  px(ctx, 2, 4, 5, 5, beer);
  px(ctx, 2, 4, 1, 5, beerLight);
  px(ctx, 4, 5, 1, 3, '#f6c453');
  // Base.
  px(ctx, 1, 9, 7, 1, glassDark);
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

/** Creates the own-art effect and HUD-icon textures once per game (no-op if they exist). */
export function createEffectTextures(scene: Phaser.Scene): void {
  defineTexture(scene, TEXTURES.shadow, 16, 6, paintShadow);
  defineTexture(scene, TEXTURES.slash, 48, 48, paintSlash);
  defineTexture(scene, TEXTURES.keyIcon, 12, 8, paintKeyIcon);
  defineTexture(scene, TEXTURES.mugIcon, 10, 10, paintMugIcon);
}
