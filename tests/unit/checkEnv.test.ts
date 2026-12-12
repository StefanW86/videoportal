import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { checkEnv } from '../../instrumentation-node';

const NAMES = ['APP_PASSWORD_HASH', 'SESSION_SECRET', 'MEDIA_SECRET'];
let exit: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  for (const name of NAMES) vi.stubEnv(name, 'x');
  exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test('alles gesetzt → läuft weiter', () => {
  checkEnv();
  expect(exit).not.toHaveBeenCalled();
});

test.each(NAMES)('%s fehlt → Abbruch mit Meldung', (name) => {
  vi.stubEnv(name, '');
  checkEnv();
  expect(exit).toHaveBeenCalledWith(1);
  expect(error.mock.calls[0][0]).toContain(`${name} fehlt`);
});
