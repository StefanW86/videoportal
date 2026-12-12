import { readdirSync } from 'node:fs';
import path from 'node:path';
import { getDb } from '../../lib/db';
import { KURSE_DIR, remuxPath, thumbPath } from '../../lib/paths';
import { getScanStatus } from '../../lib/scan/job';
import { removeDir } from './catalogEnv';

export async function waitForScan() {
  while (getScanStatus().state === 'running') await new Promise((r) => setTimeout(r, 10));
  return getScanStatus();
}

/** Nach jedem Test: laufenden Scan abwarten, Katalog, Cache und Kursordner leeren. */
export async function resetScanEnv() {
  await waitForScan();
  getDb().exec('DELETE FROM course');
  removeDir(path.dirname(remuxPath('x')));
  removeDir(path.dirname(thumbPath('x')));
  for (const name of readdirSync(KURSE_DIR)) removeDir(path.join(KURSE_DIR, name));
}
