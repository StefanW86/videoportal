import { defineConfig, devices } from '@playwright/test';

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
  projects: [
    {
      name: 'ipad-hoch',
      use: { ...devices['iPad (gen 11)'], baseURL: `http://localhost:${PORTS.hoch}` },
    },
    {
      name: 'ipad-quer',
      use: { ...devices['iPad (gen 11) landscape'], baseURL: `http://localhost:${PORTS.quer}` },
    },
    {
      name: 'iphone',
      use: { ...devices['iPhone 17'], baseURL: `http://localhost:${PORTS.iphone}` },
    },
  ],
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
