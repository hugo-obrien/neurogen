/* global process, Buffer, console */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsfxr } from 'jsfxr';

// Renders every `*.sfxr.json` preset next to this script with jsfxr and
// converts the WAV to OGG Vorbis via FFmpeg into `public/assets/sfx/`.
const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '../../public/assets/sfx');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const tmp = mkdtempSync(join(tmpdir(), 'knight-quest-sfx-'));

mkdirSync(outDir, { recursive: true });
for (const file of readdirSync(here)
  .filter((name) => name.endsWith('.sfxr.json'))
  .sort()) {
  const name = file.replace('.sfxr.json', '');
  const params = JSON.parse(readFileSync(join(here, file), 'utf8'));
  const wave = new jsfxr.SoundEffect(params).generate();
  const base64 = wave.dataURI.replace(/^data:.+;base64,/, '');
  const wav = join(tmp, `${name}.wav`);
  writeFileSync(wav, Buffer.from(base64, 'base64'));
  execFileSync(
    ffmpeg,
    [
      '-y',
      '-loglevel',
      'error',
      '-i',
      wav,
      '-c:a',
      'libvorbis',
      '-q:a',
      '5',
      join(outDir, `${name}.ogg`),
    ],
    { stdio: 'inherit' },
  );
  console.log(`${name}.ogg`);
}
rmSync(tmp, { recursive: true, force: true });
