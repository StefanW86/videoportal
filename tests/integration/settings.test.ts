import './catalogEnv';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PUT } from '../../app/api/settings/route';
import { createSessionToken, SESSION_COOKIE } from '../../lib/auth/session';
import { getPlaybackRate } from '../../lib/settings';

beforeEach(() => {
  vi.stubEnv('SESSION_SECRET', 'geheimnis');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

const put = (body: string, loggedIn = true) =>
  PUT(
    new Request('http://localhost/api/settings', {
      method: 'PUT',
      body,
      headers: loggedIn ? { cookie: `${SESSION_COOKIE}=${createSessionToken(Date.now())}` } : {},
    }),
  );

test('Tempo ist ohne Eintrag 1', () => {
  expect(getPlaybackRate()).toBe(1);
});

test('ohne Session → 401, Wert unverändert', async () => {
  expect((await put('{"playbackRate":2}', false)).status).toBe(401);
  expect(getPlaybackRate()).toBe(1);
});

test('gültiges Tempo → 204 und gespeichert', async () => {
  expect((await put('{"playbackRate":1.5}')).status).toBe(204);
  expect(getPlaybackRate()).toBe(1.5);
});

test.each(['{"playbackRate":3}', '{}', '{"playbackRate":"1.5"}', 'kein json'])(
  'ungültiger Body %s → 400, Wert unverändert',
  async (body) => {
    await put('{"playbackRate":1.25}');

    expect((await put(body)).status).toBe(400);
    expect(getPlaybackRate()).toBe(1.25);
  },
);
