import { beforeEach, expect, test } from 'vitest';
import { lockedFor, recordFailure, resetRateLimit } from '../../lib/auth/rateLimit';

const MIN = 60 * 1000;
const attempts = () =>
  (globalThis as typeof globalThis & { loginAttempts: Map<string, unknown> }).loginAttempts;

beforeEach(resetRateLimit);

test('abgelaufene Einträge anderer IPs werden beim nächsten Fehlversuch entfernt', () => {
  recordFailure('1.1.1.1', 0);
  recordFailure('2.2.2.2', 1 * MIN);
  expect(attempts().size).toBe(2);

  recordFailure('3.3.3.3', 16 * MIN);

  expect([...attempts().keys()]).toEqual(['3.3.3.3']);
});

test('aktive Sperre bleibt bis zum Ablauf, danach entfernt', () => {
  for (let i = 0; i < 5; i++) recordFailure('1.1.1.1', 0);

  recordFailure('2.2.2.2', 14 * MIN);
  expect(lockedFor('1.1.1.1', 14 * MIN)).toBe(60);
  expect(attempts().has('1.1.1.1')).toBe(true);

  recordFailure('2.2.2.2', 15 * MIN + 1);
  expect(attempts().has('1.1.1.1')).toBe(false);
});
