'use client';

import { LogOut, Menu, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ScanStatus } from '@/components/ScanStatus';
import { useScan } from '@/components/useScan';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function Header() {
  const router = useRouter();
  const { status, running, start } = useScan();

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  }

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-1 py-4">
      <h1 className="flex-1 text-2xl font-semibold sm:flex-none">Videoportal</h1>
      <ScanStatus status={status} className="order-last w-full sm:order-none sm:w-auto sm:flex-1" />
      <Button
        variant="outline"
        disabled={running}
        onClick={start}
        className="h-11 max-sm:hidden sm:ml-auto"
      >
        <RefreshCw />
        Neu einlesen
      </Button>
      <Button variant="ghost" onClick={logout} className="h-11 px-4 max-sm:hidden">
        <LogOut />
        Abmelden
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" aria-label="Menü" className="size-11 sm:hidden">
            <Menu />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled={running} onSelect={start}>
            <RefreshCw />
            Neu einlesen
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={logout}>
            <LogOut />
            Abmelden
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
