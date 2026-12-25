import type Phaser from 'phaser';
import { PIXEL_SCALE } from '../constants';

/**
 * Procedurally drawn placeholder textures ("programmer art").
 * Every sprite is authored in tiny logical pixels and scaled up with
 * PIXEL_SCALE, which keeps everything crisp and gives a pixel-art feel
 * until real CC0 / AI-generated sprites replace these keys.
 *
 * Texture keys produced here: floor, wall, tavern-floor, tavern-wall, shadow,
 * knight, greatsword, rogue, wizard, fireball, rat, keeper, bar-counter,
 * door-closed, door-open, stairs-up, slash, key-icon, mug-icon.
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

function paintGreatsword(ctx: CanvasRenderingContext2D): void {
  const c = {
    steel: '#c7d0dc',
    steelLight: '#eef3fa',
    steelDark: '#8e99aa',
    steelDeep: '#5e6878',
    tabard: '#a8323e',
    tabardDark: '#7a2130',
    gold: '#f0c04a',
    leather: '#5a3d2b',
    leatherDark: '#2c1d14',
    plume: '#e05252',
    plumeDark: '#b23a3a',
    blade: '#e8eef7',
    bladeShade: '#aab7c9',
  };

  // Legs: steel greaves and heavy boots.
  px(ctx, 6, 15, 3, 5, c.steelDark);
  px(ctx, 10, 15, 3, 5, c.steelDark);
  px(ctx, 6, 15, 1, 5, c.steel);
  px(ctx, 10, 15, 1, 5, c.steel);
  px(ctx, 5, 20, 4, 3, c.leather);
  px(ctx, 10, 20, 4, 3, c.leather);
  px(ctx, 5, 23, 4, 1, c.leatherDark);
  px(ctx, 10, 23, 4, 1, c.leatherDark);

  // Torso: crimson surcoat with a steel chest plate, gold emblem and belt.
  px(ctx, 5, 8, 9, 7, c.tabard);
  px(ctx, 5, 8, 1, 7, c.tabardDark);
  px(ctx, 13, 8, 1, 7, c.tabardDark);
  px(ctx, 6, 8, 7, 2, c.steel);
  px(ctx, 6, 8, 7, 1, c.steelLight);
  px(ctx, 12, 9, 1, 1, c.steelDark);
  px(ctx, 8, 10, 3, 2, c.gold);
  px(ctx, 9, 10, 1, 2, c.tabardDark);
  px(ctx, 5, 14, 9, 1, c.gold);
  px(ctx, 9, 14, 1, 1, c.leatherDark);

  // Heavy pauldrons.
  px(ctx, 3, 7, 4, 3, c.steel);
  px(ctx, 3, 7, 4, 1, c.steelLight);
  px(ctx, 3, 10, 4, 1, c.steelDark);
  px(ctx, 11, 7, 4, 3, c.steel);
  px(ctx, 12, 7, 3, 1, c.steelLight);
  px(ctx, 11, 10, 4, 1, c.steelDark);

  // Arms wrapped around the two-handed grip.
  px(ctx, 4, 10, 2, 4, c.steelDark);
  px(ctx, 12, 10, 2, 4, c.steelDark);
  px(ctx, 11, 13, 3, 2, c.leather);
  px(ctx, 12, 15, 3, 1, c.leatherDark);

  // Greatsword: wide blade held upright on the right side.
  px(ctx, 14, 0, 1, 1, '#ffffff');
  px(ctx, 13, 1, 3, 11, c.blade);
  px(ctx, 13, 1, 1, 11, '#ffffff');
  px(ctx, 15, 1, 1, 11, c.bladeShade);
  px(ctx, 11, 12, 5, 1, c.gold);
  px(ctx, 11, 13, 1, 1, c.gold);
  px(ctx, 13, 13, 1, 3, c.leather);
  px(ctx, 14, 13, 1, 3, c.leatherDark);
  px(ctx, 13, 16, 2, 1, c.gold);

  // Closed great helm with a red crest.
  px(ctx, 8, 0, 3, 1, c.plume);
  px(ctx, 7, 1, 5, 1, c.plume);
  px(ctx, 8, 2, 3, 1, c.plumeDark);
  px(ctx, 6, 2, 7, 5, c.steel);
  px(ctx, 7, 2, 4, 1, c.steelLight);
  px(ctx, 6, 2, 1, 5, c.steelDark);
  px(ctx, 12, 2, 1, 5, c.steelDark);
  px(ctx, 8, 4, 4, 1, '#0f1320');
  px(ctx, 8, 5, 4, 1, '#0f1320');
  px(ctx, 8, 6, 4, 1, c.steelDeep);
  px(ctx, 6, 7, 7, 1, c.steelDark);
}

function paintRogue(ctx: CanvasRenderingContext2D): void {
  const c = {
    hood: '#2f6b4a',
    hoodLight: '#46906a',
    hoodDark: '#1e4630',
    shadow: '#0f1b16',
    leather: '#5a3d2b',
    leatherLight: '#7a563c',
    leatherDark: '#2c1d14',
    skinDark: '#c48f66',
    eye: '#f2f5fa',
    scarf: '#c94f4f',
    scarfDark: '#963838',
    blade: '#e8eef7',
    bladeShade: '#aab7c9',
    gold: '#f0c04a',
  };

  // Slim legs and soft boots.
  px(ctx, 6, 15, 3, 5, c.leatherDark);
  px(ctx, 10, 15, 3, 5, c.leatherDark);
  px(ctx, 6, 15, 1, 5, c.leather);
  px(ctx, 10, 15, 1, 5, c.leather);
  px(ctx, 5, 20, 4, 3, c.leatherDark);
  px(ctx, 10, 20, 4, 3, c.leatherDark);
  px(ctx, 5, 23, 4, 1, '#1c120d');
  px(ctx, 10, 23, 4, 1, '#1c120d');

  // Tunic with a leather belt and a small pouch.
  px(ctx, 6, 9, 7, 6, c.leather);
  px(ctx, 6, 9, 1, 6, c.leatherDark);
  px(ctx, 12, 9, 1, 6, c.leatherDark);
  px(ctx, 7, 10, 5, 1, c.leatherLight);
  px(ctx, 6, 14, 7, 1, c.leatherDark);
  px(ctx, 9, 14, 1, 1, c.gold);
  px(ctx, 10, 15, 2, 2, c.leatherLight);

  // Cloak edge and red scarf trailing to the left.
  px(ctx, 4, 10, 2, 5, c.hoodDark);
  px(ctx, 6, 8, 7, 1, c.scarf);
  px(ctx, 6, 9, 3, 1, c.scarfDark);
  px(ctx, 5, 8, 1, 1, c.scarf);
  px(ctx, 3, 9, 1, 1, c.scarfDark);

  // Arms reaching down to the daggers.
  px(ctx, 3, 11, 2, 4, c.hood);
  px(ctx, 13, 11, 2, 4, c.hood);
  px(ctx, 2, 15, 2, 2, c.leather);
  px(ctx, 14, 15, 2, 2, c.leather);

  // Twin daggers pointing up.
  px(ctx, 2, 9, 1, 1, '#ffffff');
  px(ctx, 1, 10, 2, 4, c.blade);
  px(ctx, 1, 10, 1, 4, '#ffffff');
  px(ctx, 2, 10, 1, 4, c.bladeShade);
  px(ctx, 1, 14, 3, 1, c.gold);
  px(ctx, 2, 15, 1, 2, c.leatherDark);
  px(ctx, 15, 9, 1, 1, '#ffffff');
  px(ctx, 15, 10, 2, 4, c.blade);
  px(ctx, 16, 10, 1, 4, '#ffffff');
  px(ctx, 15, 10, 1, 4, c.bladeShade);
  px(ctx, 14, 14, 3, 1, c.gold);
  px(ctx, 15, 15, 1, 2, c.leatherDark);

  // Pointed hood with a shadowed face and bright eyes.
  px(ctx, 5, 2, 2, 1, c.hood);
  px(ctx, 7, 2, 4, 1, c.hoodLight);
  px(ctx, 5, 3, 9, 1, c.hood);
  px(ctx, 5, 4, 9, 4, c.hood);
  px(ctx, 5, 4, 1, 4, c.hoodDark);
  px(ctx, 13, 4, 1, 4, c.hoodDark);
  px(ctx, 6, 4, 2, 1, c.hoodLight);
  px(ctx, 7, 5, 5, 3, c.shadow);
  px(ctx, 8, 6, 1, 1, c.eye);
  px(ctx, 10, 6, 1, 1, c.eye);
  px(ctx, 9, 7, 1, 1, c.skinDark);
  px(ctx, 7, 8, 5, 1, c.hoodDark);
}

function paintWizard(ctx: CanvasRenderingContext2D): void {
  const c = {
    robe: '#4b3f9e',
    robeLight: '#6a5cd0',
    robeDark: '#2f2868',
    gold: '#f0c04a',
    goldLight: '#ffe08a',
    beard: '#e8e2d4',
    beardShade: '#c3bba8',
    skin: '#e6b58c',
    skinDark: '#c48f66',
    eye: '#1b1f2a',
    staff: '#7a5232',
    staffDark: '#4f3220',
    orb: '#ff7a1a',
    orbMid: '#ffb03a',
    orbCore: '#fff6d8',
  };

  // Long flared robe with a light front fold and gold hem.
  px(ctx, 6, 9, 7, 5, c.robe);
  px(ctx, 5, 14, 9, 5, c.robe);
  px(ctx, 4, 19, 10, 5, c.robe);
  px(ctx, 6, 9, 1, 5, c.robeDark);
  px(ctx, 12, 9, 1, 5, c.robeDark);
  px(ctx, 5, 14, 1, 5, c.robeDark);
  px(ctx, 13, 14, 1, 5, c.robeDark);
  px(ctx, 4, 19, 1, 5, c.robeDark);
  px(ctx, 6, 10, 3, 1, c.robeLight);
  px(ctx, 9, 10, 1, 12, c.robeLight);
  px(ctx, 8, 14, 1, 9, c.robeDark);
  px(ctx, 5, 22, 9, 1, c.gold);
  px(ctx, 4, 23, 10, 1, c.goldLight);
  px(ctx, 6, 13, 7, 1, c.gold);
  px(ctx, 9, 13, 1, 1, c.robeDark);

  // Sleeves and hands.
  px(ctx, 3, 10, 3, 4, c.robe);
  px(ctx, 3, 10, 1, 4, c.robeDark);
  px(ctx, 4, 14, 2, 2, c.skin);
  px(ctx, 12, 10, 3, 4, c.robe);
  px(ctx, 14, 10, 1, 4, c.robeDark);
  px(ctx, 13, 13, 2, 2, c.skin);

  // Staff with a glowing orb on top.
  px(ctx, 15, 5, 2, 19, c.staff);
  px(ctx, 15, 5, 1, 19, c.staffDark);
  px(ctx, 13, 1, 4, 4, c.orb);
  px(ctx, 14, 1, 2, 4, c.orbMid);
  px(ctx, 13, 2, 4, 2, c.orbMid);
  px(ctx, 14, 2, 2, 2, c.orbCore);

  // Head: face, eyes and a long pointed beard.
  px(ctx, 7, 6, 5, 3, c.skin);
  px(ctx, 7, 6, 2, 1, '#f4cfa9');
  px(ctx, 8, 7, 1, 1, c.eye);
  px(ctx, 10, 7, 1, 1, c.eye);
  px(ctx, 9, 8, 1, 1, c.skinDark);
  px(ctx, 6, 9, 7, 1, c.beard);
  px(ctx, 6, 10, 7, 1, c.beard);
  px(ctx, 7, 11, 5, 1, c.beard);
  px(ctx, 8, 12, 3, 1, c.beardShade);
  px(ctx, 9, 13, 1, 1, c.beardShade);
  px(ctx, 6, 9, 1, 2, c.beardShade);
  px(ctx, 12, 9, 1, 2, c.beardShade);

  // Pointed hat with a gold band and a bent tip.
  px(ctx, 4, 0, 3, 1, c.robe);
  px(ctx, 6, 1, 4, 1, c.robeLight);
  px(ctx, 6, 2, 5, 1, c.robe);
  px(ctx, 5, 3, 7, 1, c.robe);
  px(ctx, 4, 4, 9, 1, c.gold);
  px(ctx, 3, 5, 11, 1, c.robeDark);
  px(ctx, 5, 1, 1, 1, c.robeDark);
  px(ctx, 9, 2, 2, 1, c.goldLight);
}

function paintFireball(ctx: CanvasRenderingContext2D): void {
  const rim = '#c2410c';
  const orange = '#ff7a1a';
  const yellow = '#ffb03a';
  const core = '#ffd166';
  const hot = '#fff6d8';

  px(ctx, 3, 0, 4, 1, rim);
  px(ctx, 1, 1, 8, 1, rim);
  px(ctx, 0, 2, 10, 6, rim);
  px(ctx, 1, 8, 8, 1, rim);
  px(ctx, 3, 9, 4, 1, rim);

  px(ctx, 2, 1, 6, 1, orange);
  px(ctx, 1, 2, 8, 6, orange);
  px(ctx, 2, 8, 6, 1, orange);

  px(ctx, 2, 2, 6, 6, yellow);
  px(ctx, 3, 3, 4, 4, core);
  px(ctx, 4, 4, 2, 2, hot);
}

function paintRat(ctx: CanvasRenderingContext2D): void {
  const fur = '#8f8a83';
  const furDark = '#625d57';
  const furLight = '#b5aea3';
  const pink = '#e59aa3';
  const pinkDark = '#bd6f7c';
  const eye = '#ff4d4d';
  const paw = '#4a4540';

  // Tail curling behind the body (to the left).
  px(ctx, 3, 5, 1, 1, pink);
  px(ctx, 2, 6, 1, 1, pink);
  px(ctx, 1, 6, 1, 1, pinkDark);
  px(ctx, 0, 5, 1, 1, pinkDark);

  // Body with a lighter belly and back highlight.
  px(ctx, 4, 2, 5, 1, fur);
  px(ctx, 3, 3, 8, 1, fur);
  px(ctx, 2, 4, 10, 3, fur);
  px(ctx, 3, 7, 8, 1, furDark);
  px(ctx, 4, 7, 5, 1, furLight);
  px(ctx, 4, 2, 3, 1, furLight);

  // Head, snout and red eye (facing right).
  px(ctx, 11, 3, 3, 3, fur);
  px(ctx, 14, 4, 1, 2, fur);
  px(ctx, 15, 5, 1, 1, pinkDark);
  px(ctx, 13, 6, 2, 1, furLight);
  px(ctx, 12, 4, 1, 1, eye);

  // Ears.
  px(ctx, 10, 1, 2, 2, pinkDark);
  px(ctx, 10, 2, 1, 1, pink);
  px(ctx, 13, 2, 1, 1, pinkDark);

  // Paws.
  px(ctx, 4, 8, 2, 1, paw);
  px(ctx, 9, 8, 2, 1, paw);
  px(ctx, 4, 9, 2, 1, furDark);
  px(ctx, 9, 9, 2, 1, furDark);
}

function paintTavernFloor(ctx: CanvasRenderingContext2D): void {
  const base = '#7a5535';
  const seam = '#57391f';
  const highlight = '#8d6541';

  px(ctx, 0, 0, 16, 16, base);
  // Horizontal planks: dark seam + light edge every 8 logical pixels.
  px(ctx, 0, 0, 16, 1, seam);
  px(ctx, 0, 1, 16, 1, highlight);
  px(ctx, 0, 8, 16, 1, seam);
  px(ctx, 0, 9, 16, 1, highlight);
  // Short plank joints.
  px(ctx, 5, 2, 1, 6, seam);
  px(ctx, 11, 10, 1, 6, seam);
  px(ctx, 12, 3, 1, 1, '#5f3f24');
  px(ctx, 2, 12, 1, 1, '#5f3f24');
}

function paintTavernWall(ctx: CanvasRenderingContext2D): void {
  // Timber top face.
  px(ctx, 0, 0, 16, 7, '#8a5a36');
  px(ctx, 0, 0, 16, 1, '#b07a48');
  px(ctx, 5, 1, 1, 6, '#6a4226');
  px(ctx, 11, 1, 1, 6, '#6a4226');

  // Plaster front face with timber framing.
  px(ctx, 0, 7, 16, 17, '#cdb68d');
  px(ctx, 0, 7, 16, 2, '#4f3220');
  px(ctx, 0, 9, 16, 1, '#b59d76');
  px(ctx, 0, 10, 1, 11, '#5a3a22');
  px(ctx, 7, 10, 2, 11, '#5a3a22');
  px(ctx, 7, 10, 1, 11, '#7a5232');
  px(ctx, 15, 10, 1, 11, '#5a3a22');
  // Skirting board.
  px(ctx, 0, 21, 16, 1, '#8a5d34');
  px(ctx, 0, 22, 16, 1, '#6b4628');
  px(ctx, 0, 23, 16, 1, '#3a2516');
  // Plaster marks.
  px(ctx, 3, 13, 2, 1, '#c0a77e');
  px(ctx, 11, 16, 3, 1, '#c0a77e');
  px(ctx, 3, 18, 1, 1, '#b59d76');
}

function paintKeeper(ctx: CanvasRenderingContext2D): void {
  const skin = '#e6b58c';
  const skinLight = '#f4cfa9';
  const skinDark = '#c48f66';
  const hair = '#5a3a22';
  const tunic = '#7a4a2a';
  const tunicDark = '#5b351d';
  const tunicLight = '#96603a';
  const apron = '#e8e0cf';
  const apronShade = '#c9bfa9';
  const pants = '#4a3d33';
  const boots = '#2f2018';
  const eye = '#1b1f2a';

  // Trousers and boots.
  px(ctx, 6, 17, 3, 4, pants);
  px(ctx, 10, 17, 3, 4, pants);
  px(ctx, 6, 17, 1, 4, tunicDark);
  px(ctx, 10, 17, 1, 4, tunicDark);
  px(ctx, 5, 20, 4, 3, boots);
  px(ctx, 10, 20, 4, 3, boots);
  px(ctx, 5, 23, 4, 1, '#1c120d');
  px(ctx, 10, 23, 4, 1, '#1c120d');

  // Torso: brown tunic with a light apron and a dark belt.
  px(ctx, 6, 8, 8, 9, tunic);
  px(ctx, 6, 8, 1, 9, tunicDark);
  px(ctx, 13, 8, 1, 9, tunicDark);
  px(ctx, 7, 9, 6, 1, tunicLight);
  px(ctx, 7, 11, 5, 7, apron);
  px(ctx, 12, 11, 1, 7, apronShade);
  px(ctx, 9, 11, 1, 2, apronShade);
  px(ctx, 6, 16, 8, 1, tunicDark);

  // Sleeves and hands.
  px(ctx, 4, 9, 2, 5, tunic);
  px(ctx, 14, 9, 2, 5, tunic);
  px(ctx, 5, 9, 1, 2, tunicLight);
  px(ctx, 4, 14, 2, 2, skin);
  px(ctx, 14, 14, 2, 2, skin);
  px(ctx, 4, 16, 2, 1, skinDark);
  px(ctx, 14, 16, 2, 1, skinDark);

  // Head: bald top, hair on the sides, moustache.
  px(ctx, 6, 2, 7, 6, skin);
  px(ctx, 6, 2, 7, 1, skinLight);
  px(ctx, 7, 3, 3, 1, skinLight);
  px(ctx, 5, 3, 1, 4, hair);
  px(ctx, 13, 3, 1, 4, hair);
  px(ctx, 8, 4, 1, 1, eye);
  px(ctx, 11, 4, 1, 1, eye);
  px(ctx, 9, 5, 2, 1, skinDark); // nose
  px(ctx, 8, 6, 4, 1, hair); // moustache
  px(ctx, 7, 7, 5, 1, skinDark); // chin shading
}

function paintBarCounter(ctx: CanvasRenderingContext2D): void {
  const wood = '#7a4a2a';
  const woodDark = '#4f2f1a';
  const woodLight = '#b07a48';

  // Top surface with a bright edge.
  px(ctx, 0, 0, 80, 1, '#d19a63');
  px(ctx, 0, 1, 80, 4, woodLight);
  px(ctx, 0, 5, 80, 1, '#5c3a22');

  // Front panels with vertical separators.
  px(ctx, 0, 6, 80, 11, wood);
  px(ctx, 0, 6, 80, 1, '#8f5c35');
  for (let x = 0; x <= 78; x += 13) {
    px(ctx, x, 7, 1, 9, woodDark);
    px(ctx, x + 1, 7, 1, 9, '#8f5c35');
  }

  // Plinth and shadow at the floor.
  px(ctx, 0, 16, 80, 1, '#3f2616');
  px(ctx, 0, 17, 80, 1, '#2e1c10');
}

function paintDoorClosed(ctx: CanvasRenderingContext2D): void {
  const outline = '#241509';
  const wood = '#6a4526';
  const woodLight = '#8a5d35';
  const woodDark = '#4b2f1a';
  const iron = '#3a3f4a';
  const ironLight = '#8e99aa';

  px(ctx, 0, 0, 16, 20, outline);
  px(ctx, 1, 1, 14, 18, wood);
  // Planks.
  px(ctx, 5, 1, 1, 18, woodDark);
  px(ctx, 10, 1, 1, 18, woodDark);
  px(ctx, 2, 1, 1, 18, woodLight);
  px(ctx, 6, 1, 1, 18, woodLight);
  px(ctx, 11, 1, 1, 18, woodLight);
  // Iron bands.
  px(ctx, 1, 4, 14, 2, iron);
  px(ctx, 1, 14, 14, 2, iron);
  px(ctx, 2, 4, 2, 1, ironLight);
  px(ctx, 8, 4, 2, 1, ironLight);
  px(ctx, 12, 14, 2, 1, ironLight);
  px(ctx, 4, 14, 2, 1, ironLight);
  // Ring handle.
  px(ctx, 11, 9, 2, 2, '#f0c04a');
  px(ctx, 11, 9, 1, 1, '#ffe08a');
  // Threshold.
  px(ctx, 0, 19, 16, 1, '#1a120c');
}

function paintDoorOpen(ctx: CanvasRenderingContext2D): void {
  px(ctx, 0, 0, 16, 20, '#241509');
  px(ctx, 1, 1, 14, 18, '#3b2414');
  // Dark doorway with a hint of descending steps.
  px(ctx, 2, 2, 12, 17, '#07090d');
  px(ctx, 3, 13, 10, 1, '#2c3547');
  px(ctx, 2, 14, 12, 3, '#1a202c');
  px(ctx, 2, 17, 12, 2, '#262e3d');
  // Door leaf pushed open against the left jamb.
  px(ctx, 2, 2, 2, 17, '#6a4526');
  px(ctx, 2, 2, 1, 17, '#8a5d35');
  px(ctx, 4, 4, 1, 2, '#3a3f4a');
  px(ctx, 4, 13, 1, 2, '#3a3f4a');
  // Threshold.
  px(ctx, 0, 19, 16, 1, '#1a120c');
}

function paintStairsUp(ctx: CanvasRenderingContext2D): void {
  px(ctx, 0, 0, 16, 20, '#241509');
  px(ctx, 1, 1, 14, 18, '#3b4252');

  // Steps rising into the wall, brighter towards the top.
  px(ctx, 2, 2, 12, 3, '#b7c3d6');
  px(ctx, 2, 5, 12, 1, '#55637c');
  px(ctx, 2, 6, 12, 3, '#9aa8bd');
  px(ctx, 2, 9, 12, 1, '#55637c');
  px(ctx, 2, 10, 12, 3, '#7f8ea6');
  px(ctx, 2, 13, 12, 1, '#4c5a72');
  px(ctx, 2, 14, 12, 3, '#66758e');
  px(ctx, 2, 17, 12, 2, '#4c5a72');

  // Side rails.
  px(ctx, 1, 1, 1, 18, '#8a5d35');
  px(ctx, 14, 1, 1, 18, '#5a3a22');

  // Up arrow hint on the top step.
  px(ctx, 7, 2, 2, 1, '#f0c04a');
  px(ctx, 6, 3, 4, 1, '#f0c04a');
  px(ctx, 7, 4, 2, 1, '#f0c04a');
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

/** Creates all placeholder textures once per game (no-op if they already exist). */
export function createPlaceholderTextures(scene: Phaser.Scene): void {
  defineTexture(scene, TEXTURES.floor, 16, 16, paintFloor);
  defineTexture(scene, TEXTURES.wall, 16, 24, paintWall);
  defineTexture(scene, TEXTURES.tavernFloor, 16, 16, paintTavernFloor);
  defineTexture(scene, TEXTURES.tavernWall, 16, 24, paintTavernWall);
  defineTexture(scene, TEXTURES.shadow, 16, 6, paintShadow);
  defineTexture(scene, TEXTURES.knight, 18, 24, paintKnight);
  defineTexture(scene, TEXTURES.greatsword, 18, 24, paintGreatsword);
  defineTexture(scene, TEXTURES.rogue, 18, 24, paintRogue);
  defineTexture(scene, TEXTURES.wizard, 18, 24, paintWizard);
  defineTexture(scene, TEXTURES.fireball, 10, 10, paintFireball);
  defineTexture(scene, TEXTURES.rat, 16, 10, paintRat);
  defineTexture(scene, TEXTURES.keeper, 18, 24, paintKeeper);
  defineTexture(scene, TEXTURES.barCounter, 80, 18, paintBarCounter);
  defineTexture(scene, TEXTURES.doorClosed, 16, 20, paintDoorClosed);
  defineTexture(scene, TEXTURES.doorOpen, 16, 20, paintDoorOpen);
  defineTexture(scene, TEXTURES.stairsUp, 16, 20, paintStairsUp);
  defineTexture(scene, TEXTURES.slash, 48, 48, paintSlash);
  defineTexture(scene, TEXTURES.keyIcon, 12, 8, paintKeyIcon);
  defineTexture(scene, TEXTURES.mugIcon, 10, 10, paintMugIcon);
}
