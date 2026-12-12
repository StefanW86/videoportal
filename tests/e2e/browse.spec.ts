import { expect, test } from '@playwright/test';

const onDevice = (name: string) => test.info().project.name === name;

test('Startseite: Karten in Reihenfolge, kein seitliches Scrollen, Tap auf Bild öffnet den Kurs', async ({
  page,
}) => {
  await page.goto('/');
  const cards = page.locator('a[href^="/kurs/"] [data-slot="card"]');
  await expect(cards).toHaveCount(4);
  const titles = ['Grundlagen', 'Fortschritt', 'Autoplay', 'Format'];
  for (const [i, title] of titles.entries()) {
    await expect(cards.nth(i)).toContainText(title);
    await expect(cards.nth(i)).toContainText(/von \d+ gesehen/);
  }
  const scroll = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scroll.scrollWidth).toBeLessThanOrEqual(scroll.clientWidth);

  await cards.first().locator('[data-slot="thumb"]').tap();
  await expect(page).toHaveURL(/\/kurs\/[^/]+$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Grundlagen' })).toBeVisible();
});

test('iPhone: Kursraster einspaltig, Menü startet Einlesen', async ({ page }) => {
  test.skip(!onDevice('iphone'));
  await page.goto('/');
  const boxes = await page
    .locator('a[href^="/kurs/"] [data-slot="card"]')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().left));
  expect(new Set(boxes).size).toBe(1);

  await page.getByRole('button', { name: 'Menü' }).tap();
  await page.getByRole('menuitem', { name: 'Neu einlesen' }).tap();
  await expect(page.getByText(/Einlesen|Zuletzt eingelesen/)).toBeVisible();
});

test('Kursraster: 2 Spalten iPad hoch, 3 iPad quer, 1 iPhone', async ({ page }) => {
  const expected = { 'ipad-hoch': 2, 'ipad-quer': 3, iphone: 1 }[test.info().project.name]!;
  await page.goto('/');
  const columns = await page
    .locator('a[href^="/kurs/"] [data-slot="card"]')
    .first()
    .evaluate(
      (el) =>
        getComputedStyle(el.closest('a')!.parentElement!).gridTemplateColumns.split(' ').length,
    );
  expect(columns).toBe(expected);
});

test('Kursseite: Kapitel, Reihenfolge, Dauer, nicht abspielbar, ohne Nummer, Tap öffnet Video', async ({
  page,
}) => {
  test.skip(!onDevice('ipad-hoch'));
  await page.goto('/');
  await page.getByRole('link', { name: /Grundlagen/ }).click();

  const sections = page.locator('section');
  await expect(sections.nth(0)).toContainText('Einstieg');
  await expect(sections.nth(1)).toContainText('Vertiefung');
  const rows = sections.nth(1).locator('[data-slot="video-row"]');
  await expect(rows).toHaveCount(4);
  for (const [i, title] of ['Lang', 'Ohne Faststart', 'Ton AC3', 'Bonus'].entries()) {
    await expect(rows.nth(i)).toContainText(title);
  }
  await expect(rows.nth(0)).toContainText('1:30');

  const ac3 = rows.nth(2);
  await expect(ac3).toContainText('Tonformat ac3 nicht unterstützt – bitte als AAC wandeln');
  const url = page.url();
  await ac3.tap();
  await expect(page).toHaveURL(url);
  await expect(rows.nth(3)).toContainText('ohne Nummer');

  const overview = sections.nth(0).locator('[data-slot="video-row"]', { hasText: 'Überblick' });
  const box = (await overview.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width - 20, box.y + box.height / 2);
  await expect(page).toHaveURL(/\/video\/[^/]+$/);
});

test('Vorschaubild trägt Signatur und lädt', async ({ page }) => {
  test.skip(!onDevice('ipad-hoch'));
  await page.goto('/');
  const img = page.locator('[data-slot="thumb"] img').first();
  await expect(img).toHaveAttribute('src', /\?e=\d+&s=/);
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);
});

test('Neu einlesen: Button während des Laufs deaktiviert, danach Zeitstempel', async ({ page }) => {
  test.skip(!onDevice('ipad-hoch'));
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Neu einlesen' });
  await button.tap();
  await expect(button).toBeDisabled();
  await expect(page.getByText(/Einlesen … \d+\/\d+|Zuletzt eingelesen/)).toBeVisible();
  await expect(page.getByText(/Zuletzt eingelesen \d{2}\.\d{2}\.\d{4} \d{2}:\d{2}/)).toBeVisible({
    timeout: 60_000,
  });
  await expect(button).toBeEnabled();
});

test('Unbekannter Kurs: 404-Seite mit Link zur Startseite', async ({ page }) => {
  test.skip(!onDevice('ipad-hoch'));
  const response = await page.goto('/kurs/unbekannt');
  expect(response?.status()).toBe(404);
  await page.getByRole('link', { name: 'Zur Startseite' }).tap();
  await expect(page).toHaveURL('/');
});

test('Status-Abfrage scheitert: kein unbehandelter Fehler, Fortschrittsanzeige bleibt', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let calls = 0;
  await page.route('**/api/scan', (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    calls += 1;
    if (calls === 1) {
      return route.fulfill({ json: { state: 'running', done: 1, total: 3 } });
    }
    if (calls === 2) return route.abort();
    return route.fulfill({ status: 401, json: { error: 'unauthorized' } });
  });
  await page.goto('/');
  await expect(page.getByText('Einlesen … 1/3')).toBeVisible();
  await expect.poll(() => calls, { timeout: 10_000 }).toBeGreaterThanOrEqual(3);
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
  await expect(page.getByText('Einlesen … 1/3')).toBeVisible();
});
