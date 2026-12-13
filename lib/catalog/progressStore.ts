import type { DatabaseSync } from 'node:sqlite';
import { getDb } from '../db';
import { isWatchedAt } from '../progress';

export function saveProgress(
  relPath: string,
  position: number,
  duration: number,
  db: DatabaseSync = getDb(),
) {
  db.prepare(
    `INSERT INTO progress (rel_path, position, duration, watched, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (rel_path) DO UPDATE SET position = excluded.position, duration = excluded.duration,
       watched = MAX(watched, excluded.watched), updated_at = excluded.updated_at`,
  ).run(relPath, position, duration, Number(isWatchedAt(position, duration)), Date.now());
}

/** `false` setzt auch die Position zurück. */
export function setWatched(relPath: string, watched: boolean, db: DatabaseSync = getDb()) {
  db.prepare(
    `INSERT INTO progress (rel_path, position, watched, updated_at) VALUES (?, 0, ?, ?)
     ON CONFLICT (rel_path) DO UPDATE SET watched = excluded.watched,
       position = IIF(excluded.watched, position, 0), updated_at = excluded.updated_at`,
  ).run(relPath, Number(watched), Date.now());
}
