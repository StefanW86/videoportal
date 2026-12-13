import { expect, test, type Locator, type Page } from '@playwright/test';

const onDevice = (name: string) => test.info().project.name === name;
const bar = (page: Page) => page.getByRole('banner').locator('[data-slot="header-bar"]');
const style = (el: Locator, prop: string) =>
  el.evaluate((e, p) => getComputedStyle(e).getPropertyValue(p), prop);

// Speichern beim Verlassen einer Videoseite noch im Test abschließen.
test.afterEach(({ page }) => page.goto('about:blank', { waitUntil: 'networkidle' }));

test('Startseite: Glas-Kopfleiste und heller Hintergrund', async ({ page }) => {
  await page.goto('/');
  const filter = await bar(page).evaluate((e) => {
    const s = getComputedStyle(e);
    return s.backdropFilter || s.getPropertyValue('-webkit-backdrop-filter');
  });
  expect(filter).toContain('blur');
  expect(await style(page.locator('body'), 'background-color')).toBe('rgb(242, 244, 249)');
});

test('Kursseite: Breadcrumb in der Leiste, Hauptaktion im Akzent', async ({ page }) => {
  await page.goto('/');
  await page.locator('a[href^="/kurs/"]', { hasText: 'Grundlagen' }).tap();
  await expect(bar(page).getByRole('navigation', { name: 'breadcrumb' })).toContainText(
    'Grundlagen',
  );
  const main = page.getByRole('link', { name: /Fortsetzen|Von vorn/ });
  expect(await style(main, 'background-color')).toBe('rgb(88, 86, 214)');
});

test('Videoseite: Breadcrumb in der Leiste', async ({ page }) => {
  await page.goto('/');
  await page.locator('a[href^="/kurs/"]', { hasText: 'Grundlagen' }).tap();
  await page.locator('[data-slot="video-row"][href^="/video/"]').first().tap();
  await expect(bar(page).getByRole('navigation', { name: 'breadcrumb' })).toContainText(
    'Begrüßung',
  );
});

test('iPhone: Menü-Taste ≥ 44 px, Neu einlesen zeigt Status in der Leiste', async ({ page }) => {
  test.skip(!onDevice('iphone'));
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Menü' });
  const box = (await menu.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await menu.tap();
  await page.getByRole('menuitem', { name: 'Neu einlesen' }).tap();
  await expect(page.getByRole('banner')).toContainText(/Einlesen … \d+\/\d+|Zuletzt eingelesen/);
});

test('Kurs ohne Vorschaubild zeigt Verlauf mit Play-Symbol', async ({ page }) => {
  await page.goto('/');
  const thumb = page
    .locator('a[href^="/kurs/"]', { hasText: 'Format' })
    .locator('[data-slot="thumb"]');
  expect(await style(thumb, 'background-image')).toContain('linear-gradient');
  await expect(thumb.locator('svg')).toBeVisible();
});
