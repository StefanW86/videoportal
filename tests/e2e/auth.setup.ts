import { expect, test as setup } from '@playwright/test';
import { authFile, E2E_PASSWORD } from './auth';

setup('anmelden', async ({ request }, testInfo) => {
  const res = await request.post('/api/login', { data: { password: E2E_PASSWORD } });
  expect(res.status()).toBe(204);
  await request.storageState({ path: authFile(testInfo.project.name.replace(/^setup-/, '')) });
});
