/* global process, console */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Derives the CC0 sprites in `public/assets/art/` from Kenney Tiny Dungeon.
// Runs ImageMagick (`MAGICK` env or `magick` on PATH) from any working directory.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const magick = process.env.MAGICK || 'magick';
const sheet = join(root, 'public/assets/vendor/kenney-tiny-dungeon/tilemap_packed.png');
const outDir = join(root, 'public/assets/art');
mkdirSync(outDir, { recursive: true });

const tile = (col, row) => `${sheet}[16x16+${col * 16}+${row * 16}]`;
const out = (name) => join(outDir, `${name}.png`);
const run = (args) => execFileSync(magick, args);

// 18x24 logical character: 16x16 tile centered horizontally, bottom-aligned (y=8..24),
// then x3 nearest. Keeps hero/keeper physics, origins and preview layout unchanged.
function character(name, col, row) {
  run([
    '-size',
    '18x24',
    'xc:none',
    tile(col, row),
    '-geometry',
    '+1+8',
    '-composite',
    '-filter',
    'point',
    '-resize',
    '300%',
    '-depth',
    '8',
    out(name),
  ]);
}

function scaledTile(name, col, row) {
  run([tile(col, row), '+repage', '-filter', 'point', '-resize', '300%', '-depth', '8', out(name)]);
}

// 16x24 logical wall: lower 16 rows are the full tile, upper 8 rows continue it upward
// (rows 8..15 of the same tile), so stacked brick courses line up seamlessly.
function wall(name, col, row, warm) {
  const args = [
    '(',
    tile(col, row),
    '+repage',
    '-crop',
    '16x8+0+8',
    '+repage',
    ')',
    '(',
    tile(col, row),
    '+repage',
    ')',
    '-append',
  ];
  if (warm) args.push('-fill', warm, '-colorize', '45%');
  args.push('-filter', 'point', '-resize', '300%', '-depth', '8', out(name));
  run(args);
}

function counter(name, col, row) {
  run([
    tile(col, row),
    tile(col, row),
    tile(col, row),
    tile(col, row),
    tile(col, row),
    '+append',
    '-filter',
    'point',
    '-resize',
    '300%',
    '-depth',
    '8',
    out(name),
  ]);
}

// Heroes and keeper.
character('knight', 0, 8);
character('greatsword', 2, 8);
character('rogue', 3, 9);
character('wizard', 0, 7);
character('keeper', 2, 7);

// Rat.
scaledTile('rat', 3, 10);

// Fireball: flame from r2c5 (columns 4..13, rows 1..11), tile background keyed out.
run([
  sheet,
  '-crop',
  '10x11+84+33',
  '+repage',
  '-transparent',
  '#52607C',
  '-transparent',
  '#8B9BB4',
  '-transparent',
  '#C0CBDC',
  '-filter',
  'point',
  '-resize',
  '300%',
  '-depth',
  '8',
  out('fireball'),
]);

// Floors.
scaledTile('floor', 1, 3);
scaledTile('tavern-floor', 1, 4);

// Walls: cool stone bricks for the basement, warm-washed bricks for the tavern.
wall('wall', 4, 3, null);
wall('tavern-wall', 4, 3, '#c48b56');

// Door and exit stairs.
scaledTile('door-closed', 10, 3);
scaledTile('door-open', 10, 2);
scaledTile('stairs-up', 6, 1);

// Bar counter: five cabinet tiles in a row.
counter('bar-counter', 3, 6);

console.log('derived art written to', outDir);
