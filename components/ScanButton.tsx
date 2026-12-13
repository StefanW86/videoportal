'use client';

import { RefreshCw } from 'lucide-react';
import { startScan } from '@/components/useScan';
import { Button } from '@/components/ui/button';

/** Startet das Einlesen über die Kopfleiste, die den Status zeigt. */
export function ScanButton({ className }: { className?: string }) {
  return (
    <Button onClick={startScan} className={className}>
      <RefreshCw />
      Neu einlesen
    </Button>
  );
}
