import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { hashPassword, verifyPassword } from '../../lib/auth/password';
import {
  createSessionToken,
  isValidSessionToken,
  requireSession,
  SESSION_COOKIE,
} from '../../lib/auth/session';

const NOW = Date.UTC(2026, 0, 1);
const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => vi.stubEnv('SESSION_SECRET', 'geheimnis'));
afterEach(() => vi.unstubAllEnvs());

test('verifyPassword erkennt das richtige Passwort', () => {
  expect(verifyPassword('geheim', hashPassword('geheim'))).toBe(true);
});

test('verifyPassword lehnt ein falsches Passwort ab', () => {
  expect(verifyPassword('falsch', hashPassword('geheim'))).toBe(false);
});

test('hashPassword erzeugt das scrypt-Format mit Salz', () => {
  expect(hashPassword('geheim')).toMatch(
    /^scrypt\$\d+\$\d+\$\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/,
  );
  expect(hashPassword('geheim')).not.toBe(hashPassword('geheim'));
});

test.each(['', 'kaputt', 'scrypt$x$8$1$abc$def', 'scrypt$16384$8$1$$', 'scrypt$3$8$1$YWJj$ZGVm'])(
  'verifyPassword gibt bei kaputtem Hash %j false statt Ausnahme',
  (hash) => {
    expect(verifyPassword('geheim', hash)).toBe(false);
  },
);

test('Session-Token mit Ablauf in der Zukunft ist gültig', () => {
  expect(isValidSessionToken(createSessionToken(NOW), NOW + 364 * DAY)).toBe(true);
});

test('abgelaufenes Session-Token ist ungültig', () => {
  expect(isValidSessionToken(createSessionToken(NOW), NOW + 366 * DAY)).toBe(false);
});

test('Session-Token mit geändertem Signaturzeichen ist ungültig', () => {
  const token = createSessionToken(NOW);
  const last = token.at(-1) === 'A' ? 'B' : 'A';
  expect(isValidSessionToken(token.slice(0, -1) + last, NOW)).toBe(false);
});

test('Session-Token mit anderem SESSION_SECRET ist ungültig', () => {
  const token = createSessionToken(NOW);
  vi.stubEnv('SESSION_SECRET', 'anderes');
  expect(isValidSessionToken(token, NOW)).toBe(false);
});

test.each(['', 'abc', '.', '123.', 'x.y.z'])('kaputtes Token %j ist ungültig', (token) => {
  expect(isValidSessionToken(token, NOW)).toBe(false);
});

test('requireSession lässt gültige Session durch und weist sonst mit 401 ab', async () => {
  const withCookie = new Request('http://localhost/api/x', {
    headers: { cookie: `a=b; ${SESSION_COOKIE}=${createSessionToken(Date.now())}` },
  });
  expect(requireSession(withCookie)).toBeNull();

  const denied = requireSession(new Request('http://localhost/api/x'));
  expect(denied?.status).toBe(401);
  expect(await denied?.json()).toEqual({ error: 'Nicht angemeldet' });
});
