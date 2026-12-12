'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function Header() {
  const router = useRouter();

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  }

  return (
    <header className="flex items-center justify-between gap-4 py-4">
      <h1 className="text-2xl font-semibold">Videoportal</h1>
      <Button
        variant="ghost"
        aria-label="Abmelden"
        onClick={logout}
        className="size-11 sm:w-auto sm:px-4"
      >
        <LogOut />
        <span className="max-sm:hidden">Abmelden</span>
      </Button>
    </header>
  );
}
