export const VIDEO_EXTENSIONS = ['mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi'];

export type ParsedName = { nr: number | null; title: string };

const EXTENSION = new RegExp(`\\.(${VIDEO_EXTENSIONS.join('|')})$`, 'i');
const NUMBER_PREFIX = /^(\d{1,3})[ \-_.]+/;

export function parseName(name: string): ParsedName {
  const base = name.replace(EXTENSION, '').trim();
  const match = NUMBER_PREFIX.exec(base);
  if (!match) return { nr: null, title: base };
  return { nr: Number(match[1]), title: base.slice(match[0].length).trim() };
}

const collator = new Intl.Collator('de', { numeric: true });

/** Vergleich für Ordner- und Dateinamen: erst Nummer aufsteigend, dann ohne Nummer alphabetisch. */
export function byName(a: string, b: string): number {
  const pa = parseName(a);
  const pb = parseName(b);
  if (pa.nr !== null && pb.nr !== null)
    return pa.nr - pb.nr || collator.compare(pa.title, pb.title);
  if (pa.nr !== null) return -1;
  if (pb.nr !== null) return 1;
  return collator.compare(pa.title, pb.title);
}
