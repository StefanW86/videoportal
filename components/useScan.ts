'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ScanStatus } from '@/lib/scan/job';

const POLL_MS = 2000;

/** Scan-Status der API; fragt nur während `running` alle 2 s nach und lädt danach die Seite neu. */
export function useScan() {
  const router = useRouter();
  const [status, setStatus] = useState<ScanStatus | null>(null);
  const running = status?.state === 'running';

  useEffect(() => {
    fetch('/api/scan')
      .then((res) => res.json())
      .then(setStatus);
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(async () => {
      const next: ScanStatus = await (await fetch('/api/scan')).json();
      setStatus(next);
      if (next.state !== 'running') router.refresh();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, router]);

  // 409 (läuft schon) liefert denselben Status wie 202.
  async function start() {
    setStatus(await (await fetch('/api/scan', { method: 'POST' })).json());
  }

  return { status, running, start };
}
