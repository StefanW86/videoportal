const WINDOW = 15 * 60 * 1000;
const MAX_FAILURES = 5;

type Entry = { failures: number; since: number; lockedUntil?: number };

// globalThis: Route-Handler können in getrennten Modul-Instanzen laufen, die Sperre gilt prozessweit.
const store = globalThis as typeof globalThis & { loginAttempts?: Map<string, Entry> };
const attempts = (store.loginAttempts ??= new Map());

export function clientIp(req: Request): string {
  const cf = req.headers.get('cf-connecting-ip')?.split(',')[0].trim();
  return cf || req.headers.get('x-real-ip') || 'unbekannt';
}

/** Verbleibende Sperrzeit in Sekunden, 0 = nicht gesperrt. */
export function lockedFor(ip: string, now: number): number {
  const lockedUntil = attempts.get(ip)?.lockedUntil ?? 0;
  return lockedUntil > now ? Math.ceil((lockedUntil - now) / 1000) : 0;
}

function dropExpired(now: number): void {
  for (const [ip, e] of attempts) {
    if ((e.lockedUntil ?? e.since + WINDOW) <= now) attempts.delete(ip);
  }
}

export function recordFailure(ip: string, now: number): void {
  dropExpired(now);
  const entry = attempts.get(ip);
  const current = entry && !entry.lockedUntil && entry.since + WINDOW > now ? entry : undefined;
  const failures = (current?.failures ?? 0) + 1;
  attempts.set(ip, {
    failures,
    since: current?.since ?? now,
    lockedUntil: failures >= MAX_FAILURES ? now + WINDOW : undefined,
  });
}

export function recordSuccess(ip: string): void {
  attempts.delete(ip);
}

export function resetRateLimit(): void {
  attempts.clear();
}
