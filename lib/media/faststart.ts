import { closeSync, fstatSync, openSync, readSync } from 'node:fs';

type Reader = (pos: number, len: number) => Buffer;

/** Faststart = `moov` steht vor `mdat` (Top-Level-Atome). */
export function isFaststart(read: Reader, size: number): boolean {
  let pos = 0;
  while (pos + 8 <= size) {
    const head = read(pos, 8);
    if (head.length < 8) return false;
    const type = head.toString('latin1', 4, 8);
    if (type === 'moov') return true;
    if (type === 'mdat') return false;
    let atomSize = head.readUInt32BE(0);
    if (atomSize === 1) {
      const large = read(pos + 8, 8);
      if (large.length < 8) return false;
      atomSize = Number(large.readBigUInt64BE(0));
      if (atomSize < 16) return false;
    } else if (atomSize < 8) return false;
    pos += atomSize;
  }
  return false;
}

export function hasFaststart(file: string): boolean {
  const fd = openSync(file, 'r');
  try {
    return isFaststart((pos, len) => {
      const buf = Buffer.alloc(len);
      return buf.subarray(0, readSync(fd, buf, 0, len, pos));
    }, fstatSync(fd).size);
  } finally {
    closeSync(fd);
  }
}
