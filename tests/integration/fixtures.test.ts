import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';

const ROOT = 'tests/fixtures/kurse';
const FILES = [
  '01 Grundlagen/01 Einstieg/01 Begrüßung.mp4',
  '01 Grundlagen/01 Einstieg/02 Überblick.mp4',
  '01 Grundlagen/02 Vertiefung/01 Lang.mp4',
  '01 Grundlagen/02 Vertiefung/02 Ohne Faststart.mp4',
  '01 Grundlagen/02 Vertiefung/03 Ton AC3.mp4',
  '01 Grundlagen/02 Vertiefung/Bonus.mp4',
  '02 Fortschritt/01 Kapitel/01 Teil 1.mp4',
  '02 Fortschritt/01 Kapitel/02 Teil 2.mp4',
  '02 Fortschritt/01 Kapitel/03 Teil 3.mp4',
  '02 Fortschritt/01 Kapitel/04 Teil 4.mp4',
  '03 Autoplay/01 A/01 Ende.mp4',
  '03 Autoplay/02 B/01 Anfang.mp4',
  '04 Format/01 X/01 Film.mkv',
  '.nginx/Gross.MP4',
].map((f) => path.join(ROOT, f));

const mtimes = () => FILES.map((f) => statSync(f).mtimeMs);

test('npm run fixtures hat alle Dateien erzeugt und erzeugt beim zweiten Aufruf nichts neu', () => {
  expect(FILES.filter((f) => !existsSync(f))).toEqual([]);
  const before = mtimes();

  execFileSync('npm', ['run', '--silent', 'fixtures']);

  expect(mtimes()).toEqual(before);
});

test('03 Ton AC3.mp4 hat Ton ac3', () => {
  const codec = execFileSync('ffprobe', [
    '-v',
    'error',
    '-select_streams',
    'a:0',
    '-show_entries',
    'stream=codec_name',
    '-of',
    'default=nw=1:nk=1',
    path.join(ROOT, '01 Grundlagen/02 Vertiefung/03 Ton AC3.mp4'),
  ])
    .toString()
    .trim();
  expect(codec).toBe('ac3');
});
