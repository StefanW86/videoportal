import { defineConfig, devices } from '@playwright/test';
import { authFile } from './tests/e2e/auth';

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} fehlt – E2E nur über npm run e2e starten`);
  return value;
}

const PORTS = {
  hoch: env('E2E_PORT_HOCH'),
  quer: env('E2E_PORT_QUER'),
  iphone: env('E2E_PORT_IPHONE'),
};
const PW_PORT = env('PW_PORT');

const DEVICES = [
  { name: 'ipad-hoch', device: 'iPad (gen 11)', port: 'hoch' },
  { name: 'ipad-quer', device: 'iPad (gen 11) landscape', port: 'quer' },
  { name: 'iphone', device: 'iPhone 17', port: 'iphone' },
] as const;

const ALONE = /\.allein\.spec\.ts$/;

const shutdown = { signal: 'SIGTERM', timeout: 20_000 } as const;

const stack = (device: keyof typeof PORTS) => ({
  command: `scripts/e2e-server.sh ${device}`,
  url: `http://localhost:${PORTS[device]}/api/health`,
  reuseExistingServer: true,
  timeout: 120_000,
  gracefulShutdown: shutdown,
});

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  use: {
    connectOptions: { wsEndpoint: `ws://127.0.0.1:${PW_PORT}/` },
  },
  // Je Gerät meldet ein Setup-Projekt an; die Geräteprojekte übernehmen dessen Cookie.
  projects: DEVICES.flatMap(({ name, device, port }) => {
    const use = { ...devices[device], baseURL: `http://localhost:${PORTS[port]}` };
    return [
      { name: `setup-${name}`, testMatch: 'auth.setup.ts', use },
      {
        name,
        dependencies: [`setup-${name}`],
        testIgnore: ALONE,
        use: { ...use, storageState: authFile(name) },
      },
      // Ändern geräteweit sichtbaren Fortschritt (z. B. Weiterschauen): erst nach den übrigen Tests.
      {
        name: `${name}-allein`,
        dependencies: [name],
        testMatch: ALONE,
        use: { ...use, storageState: authFile(name) },
      },
    ];
  }),
  webServer: [
    stack('hoch'),
    stack('quer'),
    stack('iphone'),
    {
      command: 'scripts/pw-browser.sh',
      url: `http://127.0.0.1:${PW_PORT}/`,
      reuseExistingServer: true,
      timeout: 120_000,
      gracefulShutdown: shutdown,
    },
  ],
});
