import { expect, test } from '@playwright/test';

test('Startseite über nginx zeigt Videoportal ohne seitliches Scrollen', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1, name: 'Videoportal' })).toBeVisible();
  const scroll = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scroll.scrollWidth).toBeLessThanOrEqual(scroll.clientWidth);
});

test('GET /api/health liefert ok über nginx', async ({ request }) => {
  const res = await request.get('/api/health');

  expect(res.status()).toBe(200);
  expect(res.headers()['server']).toMatch(/^nginx/);
  expect(await res.json()).toEqual({ ok: true });
});
