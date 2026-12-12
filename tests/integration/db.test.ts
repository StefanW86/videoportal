import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { openDb } from '../../lib/db';

let dir: string;
let file: string;

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'videoportal-db-'));
  file = path.join(dir, 'videoportal.db');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const schema = (db: DatabaseSync) =>
  db.prepare('SELECT type, name, sql FROM sqlite_master ORDER BY name').all();
const count = (db: DatabaseSync, table: string) =>
  db.prepare(`SELECT count(*) AS n FROM ${table}`).get();

test('openDb legt alle Tabellen mit WAL und Fremdschlüsseln an, zweiter Aufruf ändert nichts', () => {
  const first = openDb(file);
  first.prepare("INSERT INTO setting (key, value) VALUES ('k', 'v')").run();
  const schemaBefore = schema(first);
  first.close();

  const db = openDb(file);
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map((r) => r.name);
  expect(tables).toEqual(['chapter', 'course', 'progress', 'setting', 'video']);
  expect(db.prepare('PRAGMA journal_mode').get()).toEqual({ journal_mode: 'wal' });
  expect(db.prepare('PRAGMA foreign_keys').get()).toEqual({ foreign_keys: 1 });
  expect(schema(db)).toEqual(schemaBefore);
  expect(db.prepare('SELECT key, value FROM setting').all()).toEqual([{ key: 'k', value: 'v' }]);
  db.close();
});

test('Löschen eines Kurses entfernt Kapitel und Videos, Fortschritt bleibt', () => {
  const db = openDb(file);
  db.exec(`
    INSERT INTO course (id, dir, nr, title, sort) VALUES ('c1', '01 Grundlagen', 1, 'Grundlagen', 0);
    INSERT INTO chapter (id, course_id, dir, nr, title, sort) VALUES ('k1', 'c1', '01 Einstieg', 1, 'Einstieg', 0);
    INSERT INTO video (id, chapter_id, rel_path, nr, title, sort, size, mtime, duration, playable, reason, needs_remux, mime)
      VALUES ('v1', 'k1', '01 Grundlagen/01 Einstieg/01 Begrüßung.mp4', 1, 'Begrüßung', 0, 100, 1, 10, 1, NULL, 0, 'video/mp4');
    INSERT INTO progress (rel_path, position, duration, watched, updated_at)
      VALUES ('01 Grundlagen/01 Einstieg/01 Begrüßung.mp4', 5, 10, 0, 1);
  `);

  db.prepare("DELETE FROM course WHERE id = 'c1'").run();

  expect(count(db, 'chapter')).toEqual({ n: 0 });
  expect(count(db, 'video')).toEqual({ n: 0 });
  expect(count(db, 'progress')).toEqual({ n: 1 });
  db.close();
});
