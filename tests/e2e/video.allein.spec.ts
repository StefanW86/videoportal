import { expect, test, type Page } from '@playwright/test';
import { catalogId } from '../../lib/catalog/ids';

const [TEIL_1, TEIL_2] = [1, 2].map((n) =>
  catalogId(`02 Fortschritt/01 Kapitel/0${n} Teil ${n}.mp4`),
);
const ENDE = catalogId('03 Autoplay/01 A/01 Ende.mp4');
const ANFANG = catalogId('03 Autoplay/02 B/01 Anfang.mp4');
const onDevice = (name: string) => test.info().project.name.startsWith(name);
const video = (page: Page) => page.locator('video');
const tempo = (page: Page) => page.getByRole('combobox', { name: 'Tempo' });

test.afterAll(async ({ request }) => {
  await request.put('/api/settings', { data: { playbackRate: 1 } });
  for (const id of [ENDE, ANFANG, TEIL_1, TEIL_2])
    await request.put(`/api/watched/${id}`, { data: { watched: false } });
});

// Speichern beim Verlassen einer Videoseite noch im Test abschließen.
test.afterEach(({ page }) => page.goto('about:blank', { waitUntil: 'networkidle' }));

test('„Kurs · Kapitel N“ über dem Titel, „Video x von y“ folgt „Weiter“, Tempo mit Haken', async ({
  page,
}) => {
  await page.goto(`/video/${TEIL_1}`);
  const kicker = page.getByText('Fortschritt · Kapitel 1', { exact: true });
  const title = page.getByRole('heading', { level: 2 });
  await expect(title).toHaveText('Teil 1');
  expect((await kicker.boundingBox())!.y).toBeLessThan((await title.boundingBox())!.y);
  await expect(page.getByText('Video 1 von 4', { exact: true })).toBeVisible();

  const next = page.getByRole('button', { name: 'Weiter' });
  expect(await next.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(88, 86, 214)',
  );
  await next.tap();
  await expect(title).toHaveText('Teil 2');
  await expect(page.getByText('Video 2 von 4', { exact: true })).toBeVisible();

  await tempo(page).tap();
  await page.getByRole('option', { name: '1,5×' }).tap();
  await expect(tempo(page)).toContainText('1,5×');
  await tempo(page).tap();
  const picked = page.getByRole('option', { name: '1,5×' });
  await expect(picked).toHaveAttribute('aria-selected', 'true');
  await expect(picked.locator('svg')).toBeVisible();
  expect(await picked.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(88, 86, 214)');
  await page.getByRole('option', { name: '1×', exact: true }).tap();
});

test('Autoplay-Overlay deckt das Video ab, Ring zeigt Sekunden, „Abbrechen“ stoppt', async ({
  page,
}) => {
  test.skip(!onDevice('ipad-hoch'));
  await page.goto(`/video/${ENDE}`);
  await video(page).evaluate(async (v: HTMLVideoElement) => {
    v.muted = true;
    if (v.readyState < 1)
      await new Promise((r) => v.addEventListener('loadedmetadata', r, { once: true }));
    await new Promise<void>((resolve) => {
      v.addEventListener('seeked', () => resolve(), { once: true });
      v.currentTime = v.duration - 0.5;
    });
    await v.play();
  });
  const overlay = page.locator('[data-slot="alert"]');
  await expect(overlay).toContainText('Nächstes Video in');
  const [o, v] = [(await overlay.boundingBox())!, (await video(page).boundingBox())!];
  for (const k of ['x', 'y', 'width', 'height'] as const) expect(o[k]).toBeCloseTo(v[k], 0);
  await expect(overlay.locator('[data-slot="countdown"]')).toHaveText(/^[1-5]$/);

  await overlay.getByRole('button', { name: 'Abbrechen' }).tap();
  await expect(overlay).toHaveCount(0);
  await page.waitForTimeout(6000);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Ende');
});
