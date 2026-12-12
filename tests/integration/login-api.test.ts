import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { POST as login } from '../../app/api/login/route';
import { POST as logout } from '../../app/api/logout/route';
import { hashPassword } from '../../lib/auth/password';
import { resetRateLimit } from '../../lib/auth/rateLimit';

let hash: string;
beforeAll(() => {
  hash = hashPassword('richtig');
});
beforeEach(() => {
  vi.stubEnv('APP_PASSWORD_HASH', hash);
  vi.stubEnv('SESSION_SECRET', 'geheimnis');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 0, 1));
  resetRateLimit();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

function post(body: unknown, headers: Record<string, string> = {}) {
  return login(
    new Request('http://localhost/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}
const fromA = (password: string) => post({ password }, { 'cf-connecting-ip': '10.0.0.1' });
const fromB = (password: string) => post({ password }, { 'x-real-ip': '10.0.0.2' });

test('richtiges Passwort → 204 mit Session-Cookie ohne Secure', async () => {
  const res = await post({ password: 'richtig' });

  expect(res.status).toBe(204);
  const cookie = res.headers.get('set-cookie') ?? '';
  expect(cookie).toMatch(/^vp_session=[^;]+/);
  expect(cookie).toContain('HttpOnly');
  expect(cookie).toContain('SameSite=Lax');
  expect(cookie).toContain('Path=/');
  expect(cookie).toContain('Max-Age=31536000');
  expect(cookie).not.toContain('Secure');
});

test('richtiges Passwort über https → Cookie mit Secure', async () => {
  const res = await post({ password: 'richtig' }, { 'x-forwarded-proto': 'https' });

  expect(res.status).toBe(204);
  expect(res.headers.get('set-cookie')).toContain('Secure');
});

test('falsches Passwort → 401 ohne Cookie', async () => {
  const res = await post({ password: 'falsch' });

  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({ error: 'Passwort falsch' });
  expect(res.headers.get('set-cookie')).toBeNull();
});

test.each([['kein json'], [{}], [{ password: 42 }], [null]])('Body %j → 400', async (body) => {
  const res = await post(body);
  expect(res.status).toBe(400);
});

test('5 Fehlversuche sperren die IP für 15 min, andere IP bleibt frei', async () => {
  for (let i = 0; i < 5; i++) expect((await fromA('falsch')).status).toBe(401);

  const locked = await fromA('richtig');
  expect(locked.status).toBe(429);
  const body = await locked.json();
  expect(body.retryAfter).toBe(15 * 60);
  expect(body.error).toBe('Zu viele Versuche – bitte in 15 min erneut versuchen');

  expect((await fromB('richtig')).status).toBe(204);

  vi.setSystemTime(Date.now() + 15 * 60 * 1000);
  expect((await fromA('richtig')).status).toBe(204);
});

test('50 gleichzeitige Fehlversuche: höchstens 5 werden ausgewertet, der Rest bekommt 429', async () => {
  const statuses = (await Promise.all(Array.from({ length: 50 }, () => fromA('falsch')))).map(
    (res) => res.status,
  );

  expect(statuses.filter((s) => s === 401)).toHaveLength(5);
  expect(statuses.filter((s) => s === 429)).toHaveLength(45);
});

test('Erfolg nach 3 Fehlversuchen setzt den Zähler zurück', async () => {
  for (let i = 0; i < 3; i++) await fromA('falsch');
  expect((await fromA('richtig')).status).toBe(204);

  for (let i = 0; i < 4; i++) expect((await fromA('falsch')).status).toBe(401);
  expect((await fromA('richtig')).status).toBe(204);
});

test('Fehlversuche älter als 15 min zählen nicht mit', async () => {
  for (let i = 0; i < 4; i++) await fromA('falsch');
  vi.setSystemTime(Date.now() + 16 * 60 * 1000);

  expect((await fromA('falsch')).status).toBe(401);
  expect((await fromA('richtig')).status).toBe(204);
});

test('erster Wert aus CF-Connecting-IP zählt', async () => {
  for (let i = 0; i < 5; i++)
    await post({ password: 'falsch' }, { 'cf-connecting-ip': '1.2.3.4, 5.6.7.8' });

  expect((await post({ password: 'richtig' }, { 'cf-connecting-ip': '1.2.3.4' })).status).toBe(429);
});

test('Logout → 204 und löscht das Cookie', async () => {
  const res = await logout();

  expect(res.status).toBe(204);
  expect(res.headers.get('set-cookie')).toMatch(/^vp_session=;.*Max-Age=0/);
});
