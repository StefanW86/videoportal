import type { DatabaseSync } from 'node:sqlite';
import { getDb } from './db';
import { PLAYBACK_RATES } from './playbackRates';

export const isPlaybackRate = (value: unknown): value is number =>
  PLAYBACK_RATES.includes(value as number);

export function getPlaybackRate(db: DatabaseSync = getDb()): number {
  const row = db.prepare("SELECT value FROM setting WHERE key = 'playbackRate'").get() as
    { value: string } | undefined;
  return row ? Number(row.value) : 1;
}

export function setPlaybackRate(rate: number, db: DatabaseSync = getDb()) {
  db.prepare(
    "INSERT INTO setting (key, value) VALUES ('playbackRate', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  ).run(String(rate));
}
