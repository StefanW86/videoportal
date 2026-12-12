import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DATA_DIR } from './paths';

const SCHEMA_V1 = `
  CREATE TABLE course (
    id TEXT PRIMARY KEY,
    dir TEXT NOT NULL UNIQUE,
    nr INTEGER,
    title TEXT NOT NULL,
    sort INTEGER NOT NULL
  );
  CREATE TABLE chapter (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES course ON DELETE CASCADE,
    dir TEXT NOT NULL,
    nr INTEGER,
    title TEXT NOT NULL,
    sort INTEGER NOT NULL
  );
  CREATE TABLE video (
    id TEXT PRIMARY KEY,
    chapter_id TEXT NOT NULL REFERENCES chapter ON DELETE CASCADE,
    rel_path TEXT NOT NULL UNIQUE,
    nr INTEGER,
    title TEXT NOT NULL,
    sort INTEGER NOT NULL,
    size INTEGER NOT NULL,
    mtime INTEGER NOT NULL,
    duration REAL,
    playable INTEGER NOT NULL,
    reason TEXT,
    needs_remux INTEGER NOT NULL,
    remux_done INTEGER NOT NULL DEFAULT 0,
    thumb_done INTEGER NOT NULL DEFAULT 0,
    mime TEXT NOT NULL
  );
  CREATE TABLE progress (
    rel_path TEXT PRIMARY KEY,
    position REAL NOT NULL DEFAULT 0,
    duration REAL,
    watched INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE setting (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  PRAGMA user_version = 1;
`;

export function tx<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function openDb(file: string): DatabaseSync {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
  if (user_version < 1) tx(db, () => db.exec(SCHEMA_V1));
  return db;
}

let db: DatabaseSync | undefined;

export function getDb(): DatabaseSync {
  if (!db) {
    mkdirSync(DATA_DIR, { recursive: true });
    db = openDb(path.join(DATA_DIR, 'videoportal.db'));
  }
  return db;
}
