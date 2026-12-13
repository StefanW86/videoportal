'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ScanStatus } from '@/lib/scan/job';

const POLL_MS = 2000;

/** Status der API; bei Netzwerkfehler oder Fehlerantwort (z. B. 401) `null`, der bisherige Stand bleibt. */
async function fetchStatus(init?: RequestInit): Promise<ScanStatus | null> {
  try {
    const res = await fetch('/api/scan', init);
    return res.ok || res.status === 409 ? await res.json() : null;
  } catch {
    return null;
  }
}

const START_EVENT = 'videoportal:scan-start';

/** Startet das Einlesen; ausgeführt vom `useScan` der Kopfleiste, damit nur sie den Status hält. */
export const startScan = () => window.dispatchEvent(new Event(START_EVENT));

/** Scan-Status der API; fragt nur während `running` alle 2 s nach und lädt danach die Seite neu. */
export function useScan() {
  const router = useRouter();
  const [status, setStatus] = useState<ScanStatus | null>(null);
  const running = status?.state === 'running';

  useEffect(() => {
    fetchStatus().then((next) => next && setStatus(next));
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(async () => {
      const next = await fetchStatus();
      if (!next) return;
      setStatus(next);
      if (next.state !== 'running') router.refresh();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, router]);

  useEffect(() => {
    // 409 (läuft schon) liefert denselben Status wie 202.
    const start = () => fetchStatus({ method: 'POST' }).then((next) => next && setStatus(next));
    window.addEventListener(START_EVENT, start);
    return () => window.removeEventListener(START_EVENT, start);
  }, []);

  return { status, running, start: startScan };
}
