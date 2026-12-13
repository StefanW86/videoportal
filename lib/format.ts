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

const TZ = 'Europe/Berlin';
const berlinDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const berlinHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  hour: '2-digit',
  hourCycle: 'h23',
});
const dayDate = new Intl.DateTimeFormat('de-DE', {
  timeZone: TZ,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** Kalendertag in Berlin als [Jahr, Monat, Tag]. */
function dayParts(unix: number): [number, number, number] {
  const [y, m, d] = berlinDay
    .format(unix * 1000)
    .split('-')
    .map(Number);
  return [y, m, d];
}

/** Begrüßung nach Uhrzeit in Berlin; `now` in Unix-Sekunden. */
export function greeting(now: number): string {
  const hour = Number(berlinHour.format(now * 1000));
  if (hour >= 5 && hour < 11) return 'Guten Morgen';
  if (hour >= 11 && hour < 18) return 'Guten Tag';
  return 'Guten Abend';
}

/** z. B. „Sonntag, 13. Dezember“ in Berlin. */
export const formatDayDate = (now: number) => dayDate.format(now * 1000);

/** Wann zuletzt gesehen, nach Kalendertagen in Berlin; beide Werte in Unix-Sekunden. */
export function formatLastSeen(updatedAt: number, now: number): string {
  const [y, m, d] = dayParts(updatedAt);
  const [ny, nm, nd] = dayParts(now);
  const days = Math.round((Date.UTC(ny, nm - 1, nd) - Date.UTC(y, m - 1, d)) / 86_400_000);
  if (days <= 0) return 'Heute';
  if (days === 1) return 'Gestern';
  if (days < 7) return `Vor ${days} Tagen`;
  if (days < 14) return 'Letzte Woche';
  return y === ny ? `${d}.${m}.` : `${d}.${m}.${y}`;
}

/** Gesamtdauer, z. B. „4 Std 52 Min“, unter einer Stunde „52 Min“. */
export function formatTotalDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} Min`;
  return m ? `${h} Std ${m} Min` : `${h} Std`;
}

/** „1 Video“, „5 Videos“. */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
