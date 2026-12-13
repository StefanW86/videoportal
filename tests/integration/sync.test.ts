import './catalogEnv';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { syncCatalog } from '../../lib/catalog/sync';
import { openDb } from '../../lib/db';
import { remuxPath, thumbPath } from '../../lib/paths';
import { makeTmp, mirror, removeDir } from './catalogEnv';

const FIXTURES = path.resolve('tests/fixtures/kurse');
const BEGRUESSUNG = '01 Grundlagen/01 Einstieg/01 Begrüßung.mp4';

let tmp: string;
let kurse: string;
let db: DatabaseSync;

beforeEach(() => {
  tmp = makeTmp();
  kurse = path.join(tmp, 'kurse');
  mkdirSync(kurse);
  db = openDb(path.join(tmp, 'videoportal.db'));
});
afterEach(() => {
  db.close();
  removeDir(tmp);
  removeDir(path.dirname(remuxPath('x')));
  removeDir(path.dirname(thumbPath('x')));
});

const rows = (sql: string) =>
  db
    .prepare(sql)
    .all()
    .map((r) => ({ ...r }));
const touch = (file: string) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, 'cache');
};
const videosOf = (chapter: string) =>
  rows(
    `SELECT v.title, v.nr, v.playable, v.reason, v.needs_remux, v.duration FROM video v
     JOIN chapter c ON c.id = v.chapter_id WHERE c.title = '${chapter}' ORDER BY v.sort`,
  );

test('Fixture 01 Grundlagen: Kapitel, Reihenfolge, Faststart, Tonformat, Dauer', async () => {
  mirror(kurse, '01 Grundlagen');

  const result = await syncCatalog(db, kurse);

  expect(result).toEqual({ added: 6, changed: 0, removed: 0 });
  expect(rows('SELECT title, nr FROM course')).toEqual([{ title: 'Grundlagen', nr: 1 }]);
  expect(rows('SELECT title FROM chapter ORDER BY sort')).toEqual([
    { title: 'Einstieg' },
    { title: 'Vertiefung' },
  ]);
  const vertiefung = videosOf('Vertiefung');
  expect(vertiefung.map((v) => v.title)).toEqual(['Lang', 'Ohne Faststart', 'Ton AC3', 'Bonus']);
  expect(vertiefung[0]).toMatchObject({ playable: 1, needs_remux: 0 });
  expect(vertiefung[0].duration).toBeCloseTo(90, 0);
  expect(vertiefung[1]).toMatchObject({ playable: 1, needs_remux: 1 });
  expect(vertiefung[2]).toMatchObject({
    playable: 0,
    reason: 'Tonformat ac3 nicht unterstützt – bitte als AAC wandeln',
  });
  expect(vertiefung[3]).toMatchObject({ nr: null, playable: 1 });
});

test('IDs: 12 Hex-Zeichen von SHA-1 über Kurs, Kurs/Kapitel und rel_path', async () => {
  mirror(kurse, '03 Autoplay');

  await syncCatalog(db, kurse);

  // sha1("03 Autoplay"), sha1("03 Autoplay/01 A"), sha1("03 Autoplay/01 A/01 Ende.mp4"), vorab berechnet
  expect(rows('SELECT id FROM course')).toEqual([{ id: '56839c973358' }]);
  expect(rows("SELECT id FROM chapter WHERE dir = '01 A'")).toEqual([{ id: '3fb3e817699f' }]);
  expect(rows("SELECT id FROM video WHERE title = 'Ende'")).toEqual([{ id: 'f831dba922cc' }]);
});

test('Format: mkv mit Grund; Versteckte und Nicht-Videos ignoriert; Allgemein zuerst', async () => {
  mirror(kurse, '04 Format');
  writeFileSync(path.join(kurse, '04 Format', '.DS_Store'), 'x');
  writeFileSync(path.join(kurse, '04 Format', 'cover.jpg'), 'x');
  copyFileSync(path.join(FIXTURES, BEGRUESSUNG), path.join(kurse, '04 Format', 'Direkt.mp4'));
  mkdirSync(path.join(kurse, '04 Format', '.versteckt'));
  copyFileSync(
    path.join(FIXTURES, BEGRUESSUNG),
    path.join(kurse, '04 Format', '.versteckt', 'a.mp4'),
  );
  mkdirSync(path.join(kurse, 'Leer', 'Kapitel'), { recursive: true });

  await syncCatalog(db, kurse);

  expect(rows('SELECT title, dir FROM chapter ORDER BY sort')).toEqual([
    { title: 'Allgemein', dir: '' },
    { title: 'X', dir: '01 X' },
  ]);
  expect(rows('SELECT title FROM course')).toEqual([{ title: 'Format' }]);
  expect(rows('SELECT title, playable, reason FROM video ORDER BY chapter_id, sort')).toHaveLength(
    2,
  );
  expect(videosOf('X')).toMatchObject([
    {
      title: 'Film',
      playable: 0,
      reason: 'Container mkv wird von Safari nicht unterstützt – bitte als MP4 speichern',
    },
  ]);
  expect(videosOf('Allgemein').map((v) => v.title)).toEqual(['Direkt']);
});

test('zweiter Lauf analysiert nichts; überschriebene Datei wird neu analysiert, Caches gelöscht', async () => {
  mirror(kurse, '03 Autoplay');
  const rel = '03 Autoplay/01 A/01 Ende.mp4';
  const target = path.join(kurse, rel);
  await syncCatalog(db, kurse);
  const phases: string[] = [];

  const again = await syncCatalog(db, kurse, { onProgress: (p) => phases.push(p.phase) });
  expect(again).toEqual({ added: 0, changed: 0, removed: 0 });
  expect(phases).not.toContain('analysieren');

  db.prepare('UPDATE video SET remux_done = 1, thumb_done = 1 WHERE rel_path = ?').run(rel);
  touch(remuxPath(rel));
  touch(thumbPath(rel));
  rmSync(target);
  copyFileSync(path.join(FIXTURES, rel), target);
  utimesSync(target, new Date(), new Date(Date.now() + 5000));

  const result = await syncCatalog(db, kurse);

  expect(result).toEqual({ added: 0, changed: 1, removed: 0 });
  expect(existsSync(remuxPath(rel))).toBe(false);
  expect(existsSync(thumbPath(rel))).toBe(false);
  expect(rows('SELECT remux_done, thumb_done FROM video WHERE rel_path = ' + `'${rel}'`)).toEqual([
    { remux_done: 0, thumb_done: 0 },
  ]);
});

test('entfernte Datei: Videozeile, Fortschritt und Caches weg, übrige IDs und Fortschritt bleiben', async () => {
  mirror(kurse, '03 Autoplay');
  const gone = '03 Autoplay/01 A/01 Ende.mp4';
  const kept = '03 Autoplay/02 B/01 Anfang.mp4';
  await syncCatalog(db, kurse);
  const idBefore = rows(`SELECT id FROM video WHERE rel_path = '${kept}'`);
  for (const rel of [gone, kept])
    db.prepare('INSERT INTO progress (rel_path, position, updated_at) VALUES (?, 1, 1)').run(rel);
  touch(remuxPath(gone));
  touch(thumbPath(gone));
  removeDir(path.join(kurse, '03 Autoplay', '01 A'));

  const result = await syncCatalog(db, kurse);

  expect(result).toEqual({ added: 0, changed: 0, removed: 1 });
  expect(rows('SELECT rel_path FROM video')).toEqual([{ rel_path: kept }]);
  expect(rows('SELECT id FROM video')).toEqual(idBefore);
  expect(rows('SELECT rel_path FROM progress')).toEqual([{ rel_path: kept }]);
  expect(rows('SELECT title FROM chapter')).toEqual([{ title: 'B' }]);
  expect(existsSync(remuxPath(gone))).toBe(false);
  expect(existsSync(thumbPath(gone))).toBe(false);
});

test('kaputte Datei: nicht lesbar, übrige Dateien eingelesen', async () => {
  mirror(kurse, '03 Autoplay');
  writeFileSync(
    path.join(kurse, '03 Autoplay', '01 A', '02 Kaputt.mp4'),
    Buffer.from('zufall'.repeat(500)),
  );

  await syncCatalog(db, kurse);

  expect(rows('SELECT title, playable, reason FROM video ORDER BY title')).toEqual([
    { title: 'Anfang', playable: 1, reason: null },
    { title: 'Ende', playable: 1, reason: null },
    { title: 'Kaputt', playable: 0, reason: 'Datei nicht lesbar' },
  ]);
});

test('nicht stat-bare Einträge (Dangling-Symlink) werden übersprungen, der Scan läuft weiter', async () => {
  mirror(kurse, '03 Autoplay');
  symlinkSync(path.join(tmp, 'gibt-es-nicht'), path.join(kurse, '03 Autoplay', '01 A', 'Tot.mp4'));
  symlinkSync(path.join(tmp, 'gibt-es-nicht'), path.join(kurse, '03 Autoplay', '03 Tot'));

  await syncCatalog(db, kurse);

  expect(rows('SELECT title FROM video ORDER BY title')).toEqual([
    { title: 'Anfang' },
    { title: 'Ende' },
  ]);
});

test('Datei ohne Leserecht: nicht lesbar, Scan läuft weiter', async () => {
  mirror(kurse, '03 Autoplay');
  const locked = path.join(kurse, '03 Autoplay', '01 A', '02 Gesperrt.mp4');
  copyFileSync(path.join(FIXTURES, '03 Autoplay/01 A/01 Ende.mp4'), locked);
  chmodSync(locked, 0o000);

  await syncCatalog(db, kurse);

  expect(rows('SELECT title, playable, reason FROM video ORDER BY title')).toEqual([
    { title: 'Anfang', playable: 1, reason: null },
    { title: 'Ende', playable: 1, reason: null },
    { title: 'Gesperrt', playable: 0, reason: 'Datei nicht lesbar' },
  ]);
});

test('Ausnahme während des DB-Abgleichs: Katalog bleibt im alten Stand, Fehler wird geworfen', async () => {
  mirror(kurse, '03 Autoplay');
  await syncCatalog(db, kurse);
  const before = rows('SELECT id, rel_path FROM video ORDER BY id');
  removeDir(path.join(kurse, '03 Autoplay', '01 A'));
  mirror(kurse, '02 Fortschritt');

  await expect(
    syncCatalog(db, kurse, {
      onProgress: (p) => {
        if (p.phase === 'einlesen') throw new Error('Abbruch');
      },
    }),
  ).rejects.toThrow('Abbruch');

  expect(rows('SELECT id, rel_path FROM video ORDER BY id')).toEqual(before);
  expect(rows('SELECT title FROM course')).toEqual([{ title: 'Autoplay' }]);
});

test('fehlendes kurseDir: leerer Katalog ohne Fehler', async () => {
  mirror(kurse, '03 Autoplay');
  await syncCatalog(db, kurse);

  const result = await syncCatalog(db, path.join(tmp, 'gibtsnicht'));

  expect(result).toEqual({ added: 0, changed: 0, removed: 2 });
  expect(rows('SELECT id FROM course')).toEqual([]);
  expect(rows('SELECT id FROM video')).toEqual([]);
});
