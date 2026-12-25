/* global Buffer, console */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Generates `public/assets/art/own-tiles.png` — the project's own 4x4 tilesheet
// (16x16 logical tiles at 1x; the game scales tiles x3 at load). Slot r0c0 is
// the fireball; the remaining slots are transparent for future own tiles.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = join(root, 'public/assets/art');
const outFile = join(outDir, 'own-tiles.png');

const TILE = 16;
const COLS = 4;
const ROWS = 4;
const WIDTH = TILE * COLS;
const HEIGHT = TILE * ROWS;

/** Outer dark rim -> red -> orange -> amber -> yellow -> white-hot core. */
const PALETTE = [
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
 * wavy tapering tail to the left. In the game the sprite is rotated by flight
 * direction, so "right" is the forward direction here.
 */
function flameIntensity(x, y) {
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

const rgba = new Uint8Array(WIDTH * HEIGHT * 4);

function setPixel(tileCol, tileRow, x, y, hex) {
  const offset = ((tileRow * TILE + y) * WIDTH + (tileCol * TILE + x)) * 4;
  rgba[offset] = parseInt(hex.slice(1, 3), 16);
  rgba[offset + 1] = parseInt(hex.slice(3, 5), 16);
  rgba[offset + 2] = parseInt(hex.slice(5, 7), 16);
  rgba[offset + 3] = 255;
}

// Fireball goes into slot r0c0.
for (let py = 0; py < TILE; py++) {
  for (let px = 0; px < TILE; px++) {
    const value = flameIntensity(px + 0.5, py + 0.5);
    if (value < PALETTE[0].minIntensity) continue;
    let color = PALETTE[0].color;
    for (const layer of PALETTE) {
      if (value >= layer.minIntensity) color = layer.color;
    }
    setPixel(0, 0, px, py, color);
  }
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng() {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(WIDTH, 0);
  header.writeUInt32BE(HEIGHT, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const stride = WIDTH * 4;
  const raw = Buffer.alloc((stride + 1) * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, encodePng());
console.log(`own tilesheet written: ${outFile} (${WIDTH}x${HEIGHT}, ${COLS}x${ROWS} tiles)`);
