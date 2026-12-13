import { expect, test } from '@playwright/test';

test('Scan beim Serverstart: GET /api/scan meldet done mit Videos', async ({ request }) => {
  await expect
    .poll(async () => (await request.get('/api/scan')).json(), { timeout: 60_000 })
    .toMatchObject({ state: 'done', counts: { videos: expect.any(Number) } });

  const status = await (await request.get('/api/scan')).json();
  expect(status.counts.videos).toBeGreaterThan(0);
});
