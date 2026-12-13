'use client';

import { LogOut, Menu, Play, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { ScanStatus } from '@/components/ScanStatus';
import { startScan, useScan } from '@/components/useScan';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-primary text-white">
        <Play className="size-4 fill-current" />
      </span>
      <h1 className="text-[19px] font-semibold tracking-tight">Videoportal</h1>
    </span>
  );
}

/** Glasleiste; `children` ersetzt Logo und Titel (z. B. Breadcrumb). */
export function Header({ children }: { children?: ReactNode }) {
  const router = useRouter();
  const { status, running } = useScan();

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  }

  return (
    <header className="sticky top-0 z-20 pt-3 pb-2 sm:pt-8 sm:pb-3">
      <div
        data-slot="header-bar"
        className="glass flex min-h-14 flex-wrap items-center gap-x-2 rounded-[28px] pr-1.5 pl-4 sm:h-16 sm:flex-nowrap sm:gap-x-3 sm:rounded-full sm:pr-2 sm:pl-6"
      >
        <div className="min-w-0 flex-1 sm:flex-initial">{children ?? <Brand />}</div>
        <ScanStatus
          status={status}
          className="max-sm:order-last max-sm:mb-2.5 max-sm:basis-full sm:min-w-0"
        />
        <Button
          variant="ghost"
          disabled={running}
          onClick={startScan}
          className="h-11 bg-white/60 px-4 max-sm:hidden sm:ml-auto"
        >
          <RefreshCw />
          Neu einlesen
        </Button>
        <Button
          variant="ghost"
          onClick={logout}
          className="h-11 px-4 text-muted-foreground max-sm:hidden"
        >
          <LogOut />
          Abmelden
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" aria-label="Menü" className="size-11 bg-white/60 sm:hidden">
              <Menu />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem disabled={running} onSelect={startScan}>
              <RefreshCw />
              Neu einlesen
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={logout}>
              <LogOut />
              Abmelden
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {status?.state === 'error' && (
        <Alert variant="destructive" className="mt-2">
          <AlertDescription>{status.error}</AlertDescription>
        </Alert>
      )}
    </header>
  );
}
