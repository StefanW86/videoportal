import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'vp_session';
export const SESSION_MAX_AGE = 365 * 24 * 60 * 60;

const sign = (expires: string) =>
  createHmac('sha256', process.env.SESSION_SECRET ?? '')
    .update(expires)
    .digest('base64url');

/** Token `<Ablauf unix-sek>.<HMAC>`; `now` in ms. */
export function createSessionToken(now: number): string {
  const expires = String(Math.floor(now / 1000) + SESSION_MAX_AGE);
  return `${expires}.${sign(expires)}`;
}

export function isValidSessionToken(token: string, now: number): boolean {
  const [expires, signature, ...rest] = token.split('.');
  if (rest.length || !/^\d+$/.test(expires) || !signature) return false;
  const expected = Buffer.from(sign(expires));
  const actual = Buffer.from(signature);
  return (
    actual.length === expected.length &&
    timingSafeEqual(actual, expected) &&
    Number(expires) * 1000 > now
  );
}

export function hasSession(req: Request): boolean {
  const token = req.headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === SESSION_COOKIE)?.[1];
  return !!token && isValidSessionToken(token, Date.now());
}

export const unauthorized = () => Response.json({ error: 'Nicht angemeldet' }, { status: 401 });

/** Für Route-Handler: `null` bei gültiger Session, sonst die 401-Antwort. */
export const requireSession = (req: Request): Response | null =>
  hasSession(req) ? null : unauthorized();

export function sessionCookie(value: string, maxAge: number, secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=${value}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}
