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
