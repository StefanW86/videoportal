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

  // 409 (läuft schon) liefert denselben Status wie 202.
  async function start() {
    const next = await fetchStatus({ method: 'POST' });
    if (next) setStatus(next);
  }

  return { status, running, start };
}
