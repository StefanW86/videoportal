import { NextRequest } from 'next/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import proxy, { config } from '../../proxy';
import { createSessionToken, SESSION_COOKIE } from '../../lib/auth/session';

beforeEach(() => vi.stubEnv('SESSION_SECRET', 'geheimnis'));
afterEach(() => vi.unstubAllEnvs());

function run(path: string, cookie?: string) {
  const headers = cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : undefined;
  return proxy(new NextRequest(`http://localhost${path}`, { headers }));
}
const valid = () => createSessionToken(Date.now());
const passed = (res: Response) => res.headers.get('x-middleware-next') === '1';
const location = (res: Response) => {
  const url = new URL(res.headers.get('location') ?? '');
  return url.pathname + url.search;
};

test('ohne Cookie: Seiten → 307 auf /login mit next', () => {
  const root = run('/');
  expect(root.status).toBe(307);
  expect(location(root)).toBe('/login?next=%2F');

  expect(location(run('/kurs/abc?x=1'))).toBe('/login?next=%2Fkurs%2Fabc%3Fx%3D1');
});

test('ohne Cookie: API → 401 Nicht angemeldet', async () => {
  const res = run('/api/scan');
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({ error: 'Nicht angemeldet' });
});

test('ohne Cookie: /api/health, /api/login und /login werden durchgelassen', () => {
  expect(passed(run('/api/health'))).toBe(true);
  expect(passed(run('/api/login'))).toBe(true);
  expect(passed(run('/login'))).toBe(true);
});

test('mit gültigem Cookie wird alles durchgelassen', () => {
  for (const path of ['/', '/kurs/abc?x=1', '/api/scan', '/api/health']) {
    expect(passed(run(path, valid()))).toBe(true);
  }
});

test('manipuliertes Cookie wird wie kein Cookie behandelt', () => {
  const token = valid();
  const forged = token.slice(0, -1) + (token.at(-1) === 'A' ? 'B' : 'A');

  expect(location(run('/', forged))).toBe('/login?next=%2F');
  expect(run('/api/scan', forged).status).toBe(401);
});

test('/login mit gültiger Session → / bzw. sicheres next', () => {
  expect(location(run('/login', valid()))).toBe('/');
  expect(location(run('/login?next=%2Fkurs%2Fabc%3Fx%3D1', valid()))).toBe('/kurs/abc?x=1');
});

test.each(['//evil.example', 'https://evil.example', '/\\evil.example', 'kurs'])(
  'unsicheres next %j → Weiterleitung auf /',
  (next) => {
    const res = run(`/login?next=${encodeURIComponent(next)}`, valid());
    expect(res.headers.get('location')).toBe('http://localhost/');
  },
);

test('Matcher schließt statische Dateien aus', () => {
  const matcher = new RegExp(`^${config.matcher[0]}$`);
  expect(matcher.test('/kurs/abc')).toBe(true);
  expect(matcher.test('/_next/static/chunk.js')).toBe(false);
  expect(matcher.test('/_next/image')).toBe(false);
  expect(matcher.test('/favicon.ico')).toBe(false);
});
