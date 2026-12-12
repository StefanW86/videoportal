import { expect, test } from 'vitest';
import { safeNext } from '../../lib/auth/safeNext';

test.each(['/kurse/1?x=2', '/'])('%j bleibt', (next) => {
  expect(safeNext(next)).toBe(next);
});

test.each([
  ['//evil.example'],
  ['/\\evil.example'],
  ['/\t/evil.example'],
  ['/\n/evil.example'],
  ['/\r/evil.example'],
  ['/\x00/evil.example'],
  ['/\x1f/evil.example'],
  ['/\x7f/evil.example'],
  ['/ok\t'],
  ['https://evil.example'],
  [''],
  [null],
  [undefined],
])('%j → /', (next) => {
  expect(safeNext(next)).toBe('/');
});
