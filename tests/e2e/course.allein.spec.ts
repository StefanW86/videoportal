import { expect, test, type Page } from '@playwright/test';
import { catalogId } from '../../lib/catalog/ids';

const GRUNDLAGEN = '01 Grundlagen';
const BEGRUESSUNG = catalogId(`${GRUNDLAGEN}/01 Einstieg/01 Begrüßung.mp4`);
const LANG = catalogId(`${GRUNDLAGEN}/02 Vertiefung/01 Lang.mp4`);
const onDevice = (name: string) => test.info().project.name.startsWith(name);
const chapter = (page: Page, title: string) => page.locator('section', { hasText: title });
const row = (page: Page, title: string) =>
  page.locator('[data-slot="video-item"]', { hasText: title });

test.afterAll(async ({ request }) => {
  await request.post(`/api/progress/${BEGRUESSUNG}`, { data: { position: 0, duration: 10 } });
  await request.put(`/api/watched/${LANG}`, { data: { watched: false } });
});

// Speichern beim Verlassen einer Videoseite noch im Test abschließen.
test.afterEach(({ page }) => page.goto('about:blank', { waitUntil: 'networkidle' }));

test('Kopfkarte mit Umfang, „Fortsetzen mit“ öffnet das begonnene Video, Kapitelköpfe, nicht abspielbar', async ({
  page,
  request,
}) => {
  test.skip(!onDevice('ipad-hoch'));
  await request.post(`/api/progress/${BEGRUESSUNG}`, { data: { position: 3, duration: 10 } });
  await page.goto(`/kurs/${catalogId(GRUNDLAGEN)}`);

  await expect(page.getByText(/^2 Kapitel · 5 Videos · \d+ Min$/)).toBeVisible();
  await expect(chapter(page, 'Einstieg').getByRole('heading', { level: 3 })).toContainText(
    /0\/2 gesehen/,
  );
  await expect(row(page, 'Begrüßung').getByRole('progressbar')).toBeVisible();

  const ac3 = page.locator('[data-slot="video-row"]', { hasText: 'Ton AC3' });
  await expect(ac3).toContainText('Nicht abspielbar');
  await expect(ac3).toContainText('Tonformat ac3');
  const url = page.url();
  await ac3.tap();
  await expect(page).toHaveURL(url);

  await page.getByRole('link', { name: 'Fortsetzen mit 1.1' }).tap();
  await expect(page).toHaveURL(`/video/${BEGRUESSUNG}`);
});

test('iPhone: Gesehen-Kreis am Rand der Tippfläche schaltet um, Zähler ändert sich, keine Navigation', async ({
  page,
}) => {
  test.skip(!onDevice('iphone'));
  await page.goto(`/kurs/${catalogId(GRUNDLAGEN)}`);
  const heading = chapter(page, 'Vertiefung').getByRole('heading', { level: 3 });
  await expect(heading).toContainText('0/3 gesehen');
  const toggle = row(page, 'Lang').getByRole('button', { name: 'Gesehen' });
  await toggle.scrollIntoViewIfNeeded();
  const box = (await toggle.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);

  await page.touchscreen.tap(box.x + 3, box.y + 3);
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(row(page, 'Lang').getByLabel('gesehen', { exact: true })).toBeVisible();
  await expect(heading).toContainText('1/3 gesehen');
  await expect(page).toHaveURL(`/kurs/${catalogId(GRUNDLAGEN)}`);
});
