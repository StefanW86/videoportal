import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { catalogId } from '../../lib/catalog/ids';

// Videos, die keine andere Spec-Datei abspielt.
const BEGUN = [
  catalogId('01 Grundlagen/01 Einstieg/02 Überblick.mp4'),
  catalogId('01 Grundlagen/02 Vertiefung/02 Ohne Faststart.mp4'),
];
const onDevice = (name: string) => test.info().project.name.startsWith(name);
const isPad = () => !onDevice('iphone');
const section = (page: Page) => page.getByRole('region', { name: 'Weiterschauen' });
const setPositions = (request: APIRequestContext, position: number) =>
  Promise.all(
    BEGUN.map((id) => request.post(`/api/progress/${id}`, { data: { position, duration: 10 } })),
  );

test.beforeEach(({ request }) => setPositions(request, 4));
test.afterAll(({ request }) => setPositions(request, 0));

// Speichern beim Verlassen einer Videoseite noch im Test abschließen.
test.afterEach(({ page }) => page.goto('about:blank', { waitUntil: 'networkidle' }));

test('Hero: zuletzt gesehen „Heute“, iPad „Fortsetzen bei“, Tap auf den Text öffnet das Video', async ({
  page,
}) => {
  await page.goto('/');
  const hero = section(page).locator('[data-slot="hero"]');
  await expect(hero).toContainText('Weiterschauen');
  await expect(hero).toContainText('Heute');
  if (isPad()) await expect(hero).toContainText(/Fortsetzen bei \d+:\d\d/);
  const href = await hero.getAttribute('href');

  await hero.getByRole('heading', { level: 3 }).tap();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test('Weitere Karten: „noch …“ mit zuletzt gesehen; iPhone wischbar ohne seitliches Scrollen', async ({
  page,
}) => {
  await page.goto('/');
  const more = section(page).locator('[data-slot="continue-more"]');
  await expect(more.locator('[data-slot="card"]').first()).toContainText(/noch \d+:\d\d · Heute/);
  if (onDevice('iphone')) {
    expect(await more.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto');
  }
  const scroll = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scroll.scrollWidth).toBeLessThanOrEqual(scroll.clientWidth);
});

test('Kurskarten: Ring mit Prozent, „Neu“ am Kurs ohne Fortschritt, Summenzeile', async ({
  page,
}) => {
  await page.goto('/');
  const card = (title: string) => page.locator('a[href^="/kurs/"]', { hasText: title });
  await expect(card('Grundlagen').getByRole('progressbar')).toHaveAttribute('aria-valuenow', /\d+/);
  await expect(card('Format')).toContainText('Neu');
  await expect(page.getByText(/^\d+ Kurse · \d+ Videos$/)).toBeVisible();
});

test('iPhone: Datum über dem großen Titel; iPad: Begrüßung', async ({ page }) => {
  await page.goto('/');
  const title = page.getByRole('heading', { level: 1, name: 'Videoportal' });
  await expect(title).toBeVisible();
  if (onDevice('iphone')) {
    const date = page.getByText(
      /^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag), \d{1,2}\. \p{L}+$/u,
    );
    const [d, t] = [(await date.boundingBox())!, (await title.boundingBox())!];
    expect(d.y + d.height).toBeLessThanOrEqual(t.y);
    expect(t.height).toBeGreaterThanOrEqual(34);
  } else {
    await expect(page.getByText(/^Guten (Morgen|Tag|Abend)$/)).toBeVisible();
  }
});
