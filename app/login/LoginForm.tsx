'use client';

import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { safeNext } from '@/lib/auth/safeNext';

export function LoginForm() {
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      location.assign(safeNext(new URLSearchParams(location.search).get('next')));
      return;
    }
    const body = await res.json().catch(() => ({}));
    setError(body.error ?? 'Anmeldung fehlgeschlagen');
  }

  return (
    <form onSubmit={submit} className="mt-6 grid w-full gap-4 text-left">
      <div className="grid gap-1.5">
        <Label htmlFor="password" className="px-1 text-[13px]">
          Passwort
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          className="h-12 rounded-[14px] border-border bg-white px-4 text-[17px] md:text-[17px]"
        />
      </div>
      <Button type="submit" className="h-12 rounded-[14px] text-base">
        Anmelden
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </form>
  );
}
