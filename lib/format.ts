const pad = (n: number) => String(n).padStart(2, '0');

/** `m:ss`, ab einer Stunde `h:mm:ss`. */
export function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = pad(total % 60);
  return h > 0 ? `${h}:${pad(m)}:${s}` : `${m}:${s}`;
}

/** `TT.MM.JJJJ HH:MM` in der Zeitzone des Geräts. */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Unix-Sekunden; als Funktion, weil Server-Komponenten `Date.now()` nicht direkt aufrufen dürfen (Lint). */
export const unixNow = () => Math.floor(Date.now() / 1000);
