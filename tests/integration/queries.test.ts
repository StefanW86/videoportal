import './catalogEnv';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, test } from 'vitest';
import {
  courseVideos,
  getCourse,
  getVideo,
  listCourses,
  nextPlayable,
  continueWatching,
} from '../../lib/catalog/queries';
import { syncCatalog } from '../../lib/catalog/sync';
import { openDb } from '../../lib/db';
import { makeTmp, mirror, removeDir } from './catalogEnv';

let tmp: string;
let db: DatabaseSync;
const rel = (course: string, chapter: string, file: string) => `${course}/${chapter}/${file}`;
const GRUNDLAGEN = '01 Grundlagen';
const idOf = (file: string) =>
  (db.prepare('SELECT id FROM video WHERE rel_path = ?').get(file) as { id: string }).id;

beforeEach(async () => {
  tmp = makeTmp();
  const kurse = path.join(tmp, 'kurse');
  mkdirSync(kurse);
  mirror(kurse, GRUNDLAGEN);
  mirror(kurse, '02 Fortschritt');
  db = openDb(path.join(tmp, 'videoportal.db'));
  await syncCatalog(db, kurse);
});
afterEach(() => {
  db.close();
  removeDir(tmp);
});

test('nextPlayable: nächstes abspielbares über Kapitelgrenzen, überspringt Unabspielbares, am Ende null', () => {
  const next = (file: string) => nextPlayable(idOf(file), db)?.relPath ?? null;

  expect(next(rel(GRUNDLAGEN, '01 Einstieg', '02 Überblick.mp4'))).toBe(
    rel(GRUNDLAGEN, '02 Vertiefung', '01 Lang.mp4'),
  );
  expect(next(rel(GRUNDLAGEN, '02 Vertiefung', '02 Ohne Faststart.mp4'))).toBe(
    rel(GRUNDLAGEN, '02 Vertiefung', 'Bonus.mp4'),
  );
  expect(next(rel(GRUNDLAGEN, '02 Vertiefung', 'Bonus.mp4'))).toBeNull();
});

test('courseVideos: flache Liste in Anzeigereihenfolge', () => {
  const id = listCourses(db).find((c) => c.title === 'Grundlagen')!.id;

  expect(courseVideos(id, db).map((v) => v.title)).toEqual([
    'Begrüßung',
    'Überblick',
    'Lang',
    'Ohne Faststart',
    'Ton AC3',
    'Bonus',
  ]);
});

test('listCourses: Zähler zählen nur abspielbare Videos; Kursbild; gesehen zählt Videos mit watched', () => {
  db.prepare('UPDATE video SET thumb_done = 1 WHERE rel_path = ?').run(
    rel(GRUNDLAGEN, '01 Einstieg', '01 Begrüßung.mp4'),
  );
  db.prepare('INSERT INTO progress (rel_path, watched, updated_at) VALUES (?, 1, 1)').run(
    rel(GRUNDLAGEN, '01 Einstieg', '01 Begrüßung.mp4'),
  );

  expect(listCourses(db)).toMatchObject([
    {
      title: 'Grundlagen',
      total: 5,
      watched: 1,
      coverRelPath: rel(GRUNDLAGEN, '01 Einstieg', '01 Begrüßung.mp4'),
    },
    { title: 'Fortschritt', total: 4, watched: 0 },
  ]);
});

test('listCourses: Kursbild ist das erste abspielbare Video mit Vorschaubild, sonst null', () => {
  expect(listCourses(db)[0].coverRelPath).toBeNull();

  db.prepare('UPDATE video SET thumb_done = 1 WHERE rel_path = ?').run(
    rel(GRUNDLAGEN, '01 Einstieg', '02 Überblick.mp4'),
  );

  expect(listCourses(db)[0].coverRelPath).toBe(rel(GRUNDLAGEN, '01 Einstieg', '02 Überblick.mp4'));
});

test('getCourse: Kapitel mit Videos und Fortschritt; unbekannte ID → null', () => {
  const file = rel(GRUNDLAGEN, '01 Einstieg', '01 Begrüßung.mp4');
  db.prepare('INSERT INTO progress (rel_path, position, updated_at) VALUES (?, 4.5, 1)').run(file);
  const id = listCourses(db)[0].id;

  const course = getCourse(id, db)!;

  expect(course.title).toBe('Grundlagen');
  expect(course.chapters.map((c) => [c.title, c.videos.length])).toEqual([
    ['Einstieg', 2],
    ['Vertiefung', 4],
  ]);
  expect(course.chapters[0].videos[0]).toMatchObject({
    title: 'Begrüßung',
    position: 4.5,
    watched: false,
  });
  expect(getCourse('nope', db)).toBeNull();
});

test('getVideo: mit Kurs- und Kapiteltitel; unbekannte ID → null', () => {
  expect(getVideo(idOf(rel(GRUNDLAGEN, '02 Vertiefung', '03 Ton AC3.mp4')), db)).toMatchObject({
    title: 'Ton AC3',
    courseTitle: 'Grundlagen',
    chapterTitle: 'Vertiefung',
    playable: false,
    reason: 'Tonformat ac3 nicht unterstützt – bitte als AAC wandeln',
  });
  expect(getVideo('nope', db)).toBeNull();
});

test('continueWatching: begonnene, nicht gesehene, nicht abspielbare ausgenommen; neueste zuerst, höchstens 3', () => {
  const insert = db.prepare(
    'INSERT INTO progress (rel_path, position, watched, updated_at) VALUES (?, ?, ?, ?)',
  );
  const fortschritt = (n: number) => rel('02 Fortschritt', '01 Kapitel', `0${n} Teil ${n}.mp4`);
  insert.run(fortschritt(1), 3, 0, 10);
  insert.run(fortschritt(2), 3, 0, 40);
  insert.run(fortschritt(3), 3, 1, 50);
  insert.run(fortschritt(4), 0, 0, 60);
  insert.run(rel(GRUNDLAGEN, '02 Vertiefung', '03 Ton AC3.mp4'), 3, 0, 70);
  insert.run(rel(GRUNDLAGEN, '01 Einstieg', '01 Begrüßung.mp4'), 3, 0, 30);

  expect(continueWatching(3, db).map((v) => v.relPath)).toEqual([
    fortschritt(2),
    rel(GRUNDLAGEN, '01 Einstieg', '01 Begrüßung.mp4'),
    fortschritt(1),
  ]);
  expect(continueWatching(2, db)).toHaveLength(2);
});

test('continueWatching: liefert updatedAt', () => {
  db.prepare(
    'INSERT INTO progress (rel_path, position, watched, updated_at) VALUES (?, 3, 0, 1234567)',
  ).run(rel(GRUNDLAGEN, '01 Einstieg', '01 Begrüßung.mp4'));
  expect(continueWatching(3, db)[0].updatedAt).toBe(1234);
});

test('listCourses: started erst bei Position oder gesehen eines abspielbaren Videos', () => {
  const started = () => listCourses(db).map((c) => c.started);
  expect(started()).toEqual([false, false]);

  db.prepare(
    'INSERT INTO progress (rel_path, position, watched, updated_at) VALUES (?, 5, 0, 1)',
  ).run(rel(GRUNDLAGEN, '02 Vertiefung', '03 Ton AC3.mp4'));
  expect(started()).toEqual([false, false]);

  db.prepare(
    'INSERT INTO progress (rel_path, position, watched, updated_at) VALUES (?, 0, 1, 1)',
  ).run(rel('02 Fortschritt', '01 Kapitel', '02 Teil 2.mp4'));
  expect(started()).toEqual([false, true]);
});
