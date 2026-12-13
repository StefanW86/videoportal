// Muss vor jedem Import aus lib/ geladen werden: lib/paths.ts liest DATA_DIR und KURSE_DIR beim Import.
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), 'videoportal-data-'));
process.env.KURSE_DIR = mkdtempSync(path.join(tmpdir(), 'videoportal-kurse-'));

const FIXTURES = path.resolve('tests/fixtures/kurse');

export const makeTmp = () => mkdtempSync(path.join(tmpdir(), 'videoportal-catalog-'));
export const removeDir = (dir: string) => rmSync(dir, { recursive: true, force: true });

/** Spiegelt einen Fixture-Kursordner mit Symlinks auf die Dateien (unverändert lassen!). */
export function mirror(kurse: string, course: string) {
  const walk = (rel: string) => {
    for (const name of readdirSync(path.join(FIXTURES, rel))) {
      const relChild = path.join(rel, name);
      if (statSync(path.join(FIXTURES, relChild)).isDirectory()) {
        mkdirSync(path.join(kurse, relChild), { recursive: true });
        walk(relChild);
      } else symlinkSync(path.join(FIXTURES, relChild), path.join(kurse, relChild));
    }
  };
  walk(course);
}
