import { Play } from 'lucide-react';
import type { Metadata } from 'next';
import { Card } from '@/components/ui/card';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Anmelden – Videoportal' };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center py-8">
      <Card className="glass-strong w-full max-w-[400px] items-center gap-0 rounded-[32px] p-8 text-center">
        <span className="grid size-16 place-items-center rounded-[20px] bg-primary text-white shadow-[0_12px_30px_-10px_var(--primary)]">
          <Play className="size-7 fill-current" />
        </span>
        <h1 className="mt-5 text-[28px] font-bold tracking-tight">Videoportal</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">Mit Passwort anmelden</p>
        <LoginForm />
        <p className="mt-4 text-xs text-muted-foreground">Du bleibst ein Jahr angemeldet.</p>
      </Card>
    </main>
  );
}
