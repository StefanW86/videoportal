import { PHASE_PRODUCTION_BUILD } from 'next/constants';

export async function register() {
  // Eigene Datei, damit process.exit nicht in den Edge-Build gerät.
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  (await import('./instrumentation-node')).checkEnv();
  if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD)
    (await import('./lib/scan/job')).startScan();
}
