import { expect, test } from 'vitest';
import { isFaststart } from '../../lib/media/faststart';

const atom = (type: string, payload = 4) => {
  const b = Buffer.alloc(8 + payload);
  b.writeUInt32BE(8 + payload, 0);
  b.write(type, 4, 'latin1');
  return b;
};
const atom64 = (type: string, payload = 4) => {
  const b = Buffer.alloc(16 + payload);
  b.writeUInt32BE(1, 0);
  b.write(type, 4, 'latin1');
  b.writeBigUInt64BE(BigInt(16 + payload), 8);
  return b;
};
const check = (...atoms: Buffer[]) => {
  const file = Buffer.concat(atoms);
  return isFaststart((pos, len) => file.subarray(pos, pos + len), file.length);
};

const withSize = (size: number, largeSize?: bigint) => {
  const b = Buffer.alloc(largeSize === undefined ? 8 : 16);
  b.writeUInt32BE(size, 0);
  b.write('free', 4, 'latin1');
  if (largeSize !== undefined) b.writeBigUInt64BE(largeSize, 8);
  return b;
};

test.each([
  ['64-bit-Größe 0', withSize(1, BigInt(0))],
  ['64-bit-Größe unter 16', withSize(1, BigInt(8))],
  ['Größe unter 8', withSize(4)],
])('ungültige Atomgröße (%s) → false statt Endlosschleife', (_name, bad) => {
  expect(check(atom('ftyp'), bad, atom('moov'))).toBe(false);
});

test('ftyp, moov, mdat → Faststart', () => {
  expect(check(atom('ftyp'), atom('moov'), atom('mdat'))).toBe(true);
});

test('ftyp, free, mdat, moov → kein Faststart', () => {
  expect(check(atom('ftyp'), atom('free'), atom('mdat'), atom('moov'))).toBe(false);
});

test('64-bit-mdat (Größe 1) vor moov → kein Faststart', () => {
  expect(check(atom('ftyp'), atom64('mdat'), atom('moov'))).toBe(false);
});

test('64-bit-Atom vor moov wird mit echter Größe übersprungen', () => {
  expect(check(atom('ftyp'), atom64('free'), atom('moov'), atom('mdat'))).toBe(true);
});

test('Größe 0 reicht bis Dateiende: mdat mit Größe 0 ohne moov → kein Faststart', () => {
  const mdat = atom('mdat');
  mdat.writeUInt32BE(0, 0);
  expect(check(atom('ftyp'), mdat)).toBe(false);
});
