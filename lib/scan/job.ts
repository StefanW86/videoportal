import path from 'node:path';
import { syncCatalog } from '../catalog/sync';
import { getDb } from '../db';
import { probe } from '../media/probe';
import { remux } from '../media/remux';
import { thumbnail } from '../media/thumbnail';
import { KURSE_DIR, remuxPath, thumbPath } from '../paths';

export type ScanPhase = 'einlesen' | 'analysieren' | 'umpacken' | 'vorschau';
export type ScanStatus = {
  state: 'idle' | 'running' | 'done' | 'error';
  phase?: ScanPhase;
  done: number;
  total: number;
  finishedAt?: string;
  counts?: { courses: number; videos: number; unplayable: number };
  error?: string;
};

// Über globalThis, damit Dev-HMR beim Neuladen des Moduls keinen zweiten Status anlegt.
const store = globalThis as { videoportalScan?: ScanStatus };
store.videoportalScan ??= { state: 'idle', done: 0, total: 0 };

const set = (status: ScanStatus) => {
  store.videoportalScan = status;
};
const progress = (phase: ScanPhase, done: number, total: number) =>
  set({ state: 'running', phase, done, total });

export const getScanStatus = (): ScanStatus => ({ ...store.videoportalScan! });

/** Fehler einzelner Dateien überspringen: das Video bleibt mit dem Original bzw. ohne Bild nutzbar. */
async function eachFile(
  phase: ScanPhase,
  rows: { id: string; rel_path: string; duration: number | null }[],
  work: (row: (typeof rows)[number], src: string) => Promise<void>,
) {
  for (const [i, row] of rows.entries()) {
    progress(phase, i, rows.length);
    try {
      await work(row, path.join(KURSE_DIR, row.rel_path));
    } catch (error) {
      console.error(`Scan (${phase}) ${row.rel_path}:`, error);
    }
  }
  progress(phase, rows.length, rows.length);
}

async function run() {
  const db = getDb();
  await syncCatalog(db, KURSE_DIR, { onProgress: (p) => progress(p.phase, p.done, p.total) });

  const select = (where: string) =>
    db
      .prepare(`SELECT id, rel_path, duration FROM video WHERE ${where} ORDER BY rel_path`)
      .all() as {
      id: string;
      rel_path: string;
      duration: number | null;
    }[];

  await eachFile('umpacken', select('needs_remux = 1 AND remux_done = 0'), async (row, src) => {
    const hevcTag = (await probe(src)).video.codec === 'hevc';
    await remux(src, remuxPath(row.rel_path), { hevcTag });
    db.prepare('UPDATE video SET remux_done = 1 WHERE id = ?').run(row.id);
  });
  await eachFile('vorschau', select('playable = 1 AND thumb_done = 0'), async (row, src) => {
    await thumbnail(src, thumbPath(row.rel_path), row.duration ?? 0);
    db.prepare('UPDATE video SET thumb_done = 1 WHERE id = ?').run(row.id);
  });

  const counts = db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM course) AS courses, COUNT(*) AS videos,
         COUNT(*) FILTER (WHERE playable = 0) AS unplayable FROM video`,
    )
    .get() as { courses: number; videos: number; unplayable: number };
  set({
    ...store.videoportalScan!,
    state: 'done',
    finishedAt: new Date().toISOString(),
    counts: { ...counts },
  });
}

/** Startet den Scan im Hintergrund; läuft schon einer, bleibt es bei diesem. */
export function startScan(): { started: boolean; status: ScanStatus } {
  if (store.videoportalScan!.state === 'running')
    return { started: false, status: getScanStatus() };
  set({ state: 'running', phase: 'einlesen', done: 0, total: 0 });
  run().catch((error: unknown) =>
    set({
      ...store.videoportalScan!,
      state: 'error',
      error: error instanceof Error ? error.message : String(error),
    }),
  );
  return { started: true, status: getScanStatus() };
}
