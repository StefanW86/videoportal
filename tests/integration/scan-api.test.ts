import './catalogEnv';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { GET, POST } from '../../app/api/scan/route';
import { createSessionToken, SESSION_COOKIE } from '../../lib/auth/session';
import { KURSE_DIR } from '../../lib/paths';
import { mirror } from './catalogEnv';
import { resetScanEnv, waitForScan } from './scanEnv';

beforeEach(() => {
  vi.stubEnv('SESSION_SECRET', 'geheimnis');
});
afterEach(async () => {
  await resetScanEnv();
  vi.unstubAllEnvs();
});

const req = (method: string, loggedIn = true) =>
  new Request('http://localhost/api/scan', {
    method,
    headers: loggedIn ? { cookie: `${SESSION_COOKIE}=${createSessionToken(Date.now())}` } : {},
  });

test('ohne Session → 401 für GET und POST', async () => {
  expect((await GET(req('GET', false))).status).toBe(401);
  expect((await POST(req('POST', false))).status).toBe(401);
});

test('POST → 202 mit Status, sofort erneut → 409; GET → Status-JSON', async () => {
  mirror(KURSE_DIR, '01 Grundlagen');

  const started = await POST(req('POST'));
  const again = await POST(req('POST'));

  expect(started.status).toBe(202);
  expect(await started.json()).toMatchObject({ state: 'running' });
  expect(again.status).toBe(409);
  expect(await again.json()).toMatchObject({ state: 'running' });
  const running = await GET(req('GET'));
  expect(running.status).toBe(200);
  expect(await running.json()).toEqual({
    state: 'running',
    phase: expect.any(String),
    done: expect.any(Number),
    total: expect.any(Number),
  });

  await waitForScan();
  const done = await (await GET(req('GET'))).json();
  expect(done).toEqual({
    state: 'done',
    phase: expect.any(String),
    done: expect.any(Number),
    total: expect.any(Number),
    finishedAt: expect.any(String),
    counts: { courses: 1, videos: 6, unplayable: 1 },
  });
});
