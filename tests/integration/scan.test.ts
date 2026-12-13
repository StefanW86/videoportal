import './catalogEnv';
import { chmodSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { getDb } from '../../lib/db';
import { KURSE_DIR, remuxPath, thumbPath } from '../../lib/paths';
import { getScanStatus, startScan } from '../../lib/scan/job';
import { mirror } from './catalogEnv';
import { resetScanEnv, waitForScan } from './scanEnv';

const VERTIEFUNG = '01 Grundlagen/02 Vertiefung';
const PLAYABLE = [
  '01 Grundlagen/01 Einstieg/01 Begrüßung.mp4',
  '01 Grundlagen/01 Einstieg/02 Überblick.mp4',
  `${VERTIEFUNG}/01 Lang.mp4`,
  `${VERTIEFUNG}/02 Ohne Faststart.mp4`,
  `${VERTIEFUNG}/Bonus.mp4`,
];
const AC3 = `${VERTIEFUNG}/03 Ton AC3.mp4`;

afterEach(resetScanEnv);

const cacheMtimes = () =>
  [remuxPath(`${VERTIEFUNG}/02 Ohne Faststart.mp4`), ...PLAYABLE.map(thumbPath)].map(
    (file) => statSync(file).mtimeMs,
  );

test('kompletter Scan über 01 Grundlagen: Remux nur Ohne Faststart, Vorschaubilder, Status done', async () => {
  mirror(KURSE_DIR, '01 Grundlagen');

  expect(startScan().started).toBe(true);
  const status = await waitForScan();

  expect(status).toMatchObject({
    state: 'done',
    counts: { courses: 1, videos: 6, unplayable: 1 },
  });
  expect(new Date(status.finishedAt!).toISOString()).toBe(status.finishedAt);
  for (const rel of [...PLAYABLE, AC3])
    expect(existsSync(remuxPath(rel)), rel).toBe(rel.endsWith('02 Ohne Faststart.mp4'));
  for (const rel of PLAYABLE) expect(existsSync(thumbPath(rel)), rel).toBe(true);
  expect(existsSync(thumbPath(AC3))).toBe(false);
  const flags = getDb()
    .prepare('SELECT COUNT(*) AS n FROM video WHERE playable = 1 AND thumb_done = 1')
    .get() as { n: number };
  expect(flags.n).toBe(5);
});

test('zweiter Scan ohne Änderung lässt die Cache-Dateien unverändert', async () => {
  mirror(KURSE_DIR, '01 Grundlagen');
  startScan();
  await waitForScan();
  const before = cacheMtimes();

  startScan();
  const status = await waitForScan();

  expect(status.state).toBe('done');
  expect(cacheMtimes()).toEqual(before);
});

test('startScan zweimal nacheinander: zweiter started=false; running mit wachsendem done', async () => {
  mirror(KURSE_DIR, '01 Grundlagen');

  const first = startScan();
  const second = startScan();

  expect(first.started).toBe(true);
  expect(second).toMatchObject({ started: false, status: { state: 'running' } });
  const seen: { phase?: string; done: number }[] = [];
  while (getScanStatus().state === 'running') {
    const { phase, done } = getScanStatus();
    seen.push({ phase, done });
    await new Promise((r) => setTimeout(r, 5));
  }
  const grows = seen.some(
    (s, i) => i > 0 && s.phase === seen[i - 1].phase && s.done > seen[i - 1].done,
  );
  expect(grows).toBe(true);
});

test('Absturz (Kursordner nicht lesbar) → state error mit Meldung', async () => {
  const locked = path.join(KURSE_DIR, '05 Gesperrt');
  mkdirSync(locked, { mode: 0o000 });
  try {
    startScan();
    const status = await waitForScan();

    expect(status.state).toBe('error');
    expect(status.error).toMatch(/EACCES/);
  } finally {
    chmodSync(locked, 0o755);
  }
});
