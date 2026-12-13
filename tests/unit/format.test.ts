import { expect, test } from 'vitest';
import {
  formatDayDate,
  formatDuration,
  formatLastSeen,
  formatTotalDuration,
  greeting,
  plural,
} from '../../lib/format';

test('formatDuration: m:ss, ab einer Stunde h:mm:ss', () => {
  expect(formatDuration(5)).toBe('0:05');
  expect(formatDuration(605)).toBe('10:05');
  expect(formatDuration(3725)).toBe('1:02:05');
});

// Unix-Sekunden aus einer UTC-Zeitangabe; Dezember: Berlin = UTC+1, Juli: UTC+2.
const at = (iso: string) => Date.parse(iso) / 1000;

test('greeting: Grenzen in Europe/Berlin', () => {
  expect(greeting(at('2026-12-13T03:59:00Z'))).toBe('Guten Abend'); // 4:59
  expect(greeting(at('2026-12-13T04:00:00Z'))).toBe('Guten Morgen'); // 5:00
  expect(greeting(at('2026-12-13T09:59:00Z'))).toBe('Guten Morgen'); // 10:59
  expect(greeting(at('2026-12-13T10:00:00Z'))).toBe('Guten Tag'); // 11:00
  expect(greeting(at('2026-12-13T16:59:00Z'))).toBe('Guten Tag'); // 17:59
  expect(greeting(at('2026-12-13T17:00:00Z'))).toBe('Guten Abend'); // 18:00
  expect(greeting(at('2026-07-01T03:00:00Z'))).toBe('Guten Morgen'); // Sommerzeit 5:00
});

test('formatDayDate: Wochentag, Tag und Monat in Europe/Berlin', () => {
  expect(formatDayDate(at('2026-12-13T10:00:00Z'))).toBe('Sonntag, 13. Dezember');
  expect(formatDayDate(at('2026-12-13T23:30:00Z'))).toBe('Montag, 14. Dezember');
});

test('formatLastSeen: Kalendertage in Europe/Berlin', () => {
  const now = at('2026-12-13T12:00:00Z');
  const day = 86_400;
  expect(formatLastSeen(now - 60, now)).toBe('Heute');
  expect(formatLastSeen(now - day, now)).toBe('Gestern');
  expect(formatLastSeen(now - 2 * day, now)).toBe('Vor 2 Tagen');
  expect(formatLastSeen(now - 6 * day, now)).toBe('Vor 6 Tagen');
  expect(formatLastSeen(now - 7 * day, now)).toBe('Letzte Woche');
  expect(formatLastSeen(now - 13 * day, now)).toBe('Letzte Woche');
  expect(formatLastSeen(at('2026-11-29T12:00:00Z'), now)).toBe('29.11.');
  expect(formatLastSeen(at('2025-11-03T12:00:00Z'), now)).toBe('3.11.2025');
});

test('formatLastSeen: Mitternacht Berlin statt UTC', () => {
  // 00:30 Berlin am 14.12. = 23:30 UTC am 13.12.
  const now = at('2026-12-13T23:30:00Z');
  expect(formatLastSeen(at('2026-12-13T22:50:00Z'), now)).toBe('Gestern'); // 23:50 Berlin
  expect(formatLastSeen(at('2026-12-13T23:10:00Z'), now)).toBe('Heute'); // 00:10 Berlin
});

test('formatLastSeen: über den Jahreswechsel', () => {
  const now = at('2027-01-02T12:00:00Z');
  expect(formatLastSeen(at('2026-12-31T12:00:00Z'), now)).toBe('Vor 2 Tagen');
  expect(formatLastSeen(at('2026-12-01T12:00:00Z'), now)).toBe('1.12.2026');
});

test('formatTotalDuration: Stunden und Minuten', () => {
  expect(formatTotalDuration(0)).toBe('0 Min');
  expect(formatTotalDuration(3120)).toBe('52 Min');
  expect(formatTotalDuration(17520)).toBe('4 Std 52 Min');
  expect(formatTotalDuration(3600)).toBe('1 Std');
});

test('plural: Einzahl bei 1', () => {
  expect(plural(1, 'Video', 'Videos')).toBe('1 Video');
  expect(plural(0, 'Video', 'Videos')).toBe('0 Videos');
  expect(plural(5, 'Kurs', 'Kurse')).toBe('5 Kurse');
});
