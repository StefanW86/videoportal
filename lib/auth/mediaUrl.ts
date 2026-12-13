import { createHash } from 'node:crypto';

const VALIDITY = 24 * 60 * 60;

/** Signierter Link für nginx `secure_link`; `now` in Unix-Sekunden. */
export function signMediaUrl(prefix: string, rel: string, now: number): string {
  const expires = now + VALIDITY;
  const signature = createHash('md5')
    .update(`${expires}/${prefix}/${rel} ${process.env.MEDIA_SECRET}`)
    .digest('base64url');
  const path = `/${prefix}/${rel.split('/').map(encodeURIComponent).join('/')}`;
  return `${path}?e=${expires}&s=${signature}`;
}

/** Signiertes Vorschaubild eines Videos, sonst `null`. */
export const thumbUrl = (
  v: { playable: boolean; thumbDone: boolean; relPath: string },
  now: number,
) => (v.playable && v.thumbDone ? signMediaUrl('thumbs', `${v.relPath}.jpg`, now) : null);
