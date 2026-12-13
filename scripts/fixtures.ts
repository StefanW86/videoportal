// Erzeugt die Test-Videos idempotent: vorhandene Dateien bleiben unangetastet.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync } from 'node:fs';
import path from 'node:path';
import { FFMPEG_PATH } from '../lib/paths.ts';

const ROOT = path.join(import.meta.dirname, '..', 'tests', 'fixtures', 'kurse');

type Fixture = { file: string; seconds: number; args?: string[]; faststart?: boolean };

const FIXTURES: Fixture[] = [
  { file: '01 Grundlagen/01 Einstieg/01 Begrüßung.mp4', seconds: 10 },
  { file: '01 Grundlagen/01 Einstieg/02 Überblick.mp4', seconds: 10 },
  { file: '01 Grundlagen/02 Vertiefung/01 Lang.mp4', seconds: 90, args: ['-b:v', '4M'] },
  { file: '01 Grundlagen/02 Vertiefung/02 Ohne Faststart.mp4', seconds: 10, faststart: false },
  { file: '01 Grundlagen/02 Vertiefung/03 Ton AC3.mp4', seconds: 10, args: ['-c:a', 'ac3'] },
  { file: '01 Grundlagen/02 Vertiefung/Bonus.mp4', seconds: 10 },
  ...[1, 2, 3, 4].map((n) => ({
    file: `02 Fortschritt/01 Kapitel/0${n} Teil ${n}.mp4`,
    seconds: 8,
  })),
  { file: '03 Autoplay/01 A/01 Ende.mp4', seconds: 4 },
  { file: '03 Autoplay/02 B/01 Anfang.mp4', seconds: 4 },
  { file: '04 Format/01 X/01 Film.mkv', seconds: 4 },
  // Versteckter Ordner: der Scan ignoriert ihn, nginx liefert ihn trotzdem (Endung groß).
  { file: '.nginx/Gross.MP4', seconds: 2 },
];

for (const { file, seconds, args = [], faststart = true } of FIXTURES) {
  const target = path.join(ROOT, file);
  if (existsSync(target)) continue;
  mkdirSync(path.dirname(target), { recursive: true });
  // Erst unter Temp-Namen schreiben: ein abgebrochener Lauf hinterlässt keine halbe Datei,
  // die beim nächsten Lauf als vorhanden gälte.
  const partial = path.join(path.dirname(target), `.partial${path.extname(file)}`);
  execFileSync(FFMPEG_PATH, [
    '-v',
    'error',
    '-y',
    '-f',
    'lavfi',
    '-i',
    'testsrc=size=640x360:rate=25',
    '-f',
    'lavfi',
    '-i',
    'sine',
    '-t',
    String(seconds),
    '-c:v',
    'libx264',
    '-profile:v',
    'high',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    ...args,
    ...(faststart && file.endsWith('.mp4') ? ['-movflags', '+faststart'] : []),
    partial,
  ]);
  renameSync(partial, target);
  console.log(`Fixture erzeugt: ${file}`);
}
