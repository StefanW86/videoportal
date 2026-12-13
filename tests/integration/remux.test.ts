import './catalogEnv';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { hasFaststart } from '../../lib/media/faststart';
import { probe } from '../../lib/media/probe';
import { remux } from '../../lib/media/remux';
import { thumbnail } from '../../lib/media/thumbnail';
import { makeTmp, removeDir } from './catalogEnv';

const VERTIEFUNG = path.resolve('tests/fixtures/kurse/01 Grundlagen/02 Vertiefung');
const OHNE_FASTSTART = path.join(VERTIEFUNG, '02 Ohne Faststart.mp4');

let tmp: string;
beforeEach(() => {
  tmp = makeTmp();
});
afterEach(() => removeDir(tmp));

const sha1 = (file: string) => createHash('sha1').update(readFileSync(file)).digest('hex');

test('remux: Faststart, gleiche Dauer und Codecs, Quelle unverändert, keine Temp-Datei', async () => {
  const dest = path.join(tmp, 'Kurs & Ü', '02 Ohne Faststart.mp4');
  const hashBefore = sha1(OHNE_FASTSTART);
  expect(hasFaststart(OHNE_FASTSTART)).toBe(false);

  await remux(OHNE_FASTSTART, dest, { hevcTag: false });

  expect(hasFaststart(dest)).toBe(true);
  const [src, out] = [await probe(OHNE_FASTSTART), await probe(dest)];
  expect(Math.abs(out.duration - src.duration)).toBeLessThanOrEqual(0.1);
  expect(out.video.codec).toBe(src.video.codec);
  expect(out.audio?.codec).toBe(src.audio?.codec);
  expect(sha1(OHNE_FASTSTART)).toBe(hashBefore);
  expect(readdirSync(path.dirname(dest))).toEqual(['02 Ohne Faststart.mp4']);
});

test('remux: ungültige Quelle → Fehler, weder Ziel- noch Temp-Datei', async () => {
  const dest = path.join(tmp, 'Kurs', 'kaputt.mp4');

  await expect(
    remux(path.join(tmp, 'gibt-es-nicht.mp4'), dest, { hevcTag: false }),
  ).rejects.toThrow();

  expect(existsSync(dest)).toBe(false);
  const left = existsSync(path.dirname(dest)) ? readdirSync(path.dirname(dest)) : [];
  expect(left).toEqual([]);
});

test('thumbnail: JPEG mit Breite 480', async () => {
  const dest = path.join(tmp, 'thumbs', '01 Lang.mp4.jpg');

  await thumbnail(path.join(VERTIEFUNG, '01 Lang.mp4'), dest, 90);

  const info = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', dest], {
      encoding: 'utf8',
    }),
  ) as { streams: { codec_name: string; width: number }[] };
  expect(info.streams[0]).toMatchObject({ codec_name: 'mjpeg', width: 480 });
  expect(readFileSync(dest).subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
  expect(readdirSync(path.dirname(dest))).toEqual(['01 Lang.mp4.jpg']);
});
