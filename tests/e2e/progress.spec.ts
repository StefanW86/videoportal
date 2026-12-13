import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { catalogId } from '../../lib/catalog/ids';

const onDevice = (name: string) => test.info().project.name === name;
const idOf = (n: number) => catalogId(`02 Fortschritt/01 Kapitel/0${n} Teil ${n}.mp4`);
const [TEIL_1, TEIL_2, TEIL_3, TEIL_4] = [1, 2, 3, 4].map(idOf);

const video = (page: Page) => page.locator('video');
const time = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => v.currentTime);
const ready = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => v.readyState);
const isSave = (position: number) => (r: import('@playwright/test').Response) =>
  r.url().includes('/api/progress/') && r.request().postDataJSON().position >= position;
const row = (page: Page, title: string) =>
  page.locator('[data-slot="video-item"]', { hasText: title });
const continueSection = (page: Page) => page.getByRole('region', { name: 'Weiterschauen' });

const play = (page: Page) =>
  video(page).evaluate((v: HTMLVideoElement) => {
    v.muted = true;
    return v.play();
  });
const pause = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => v.pause());
const seek = (page: Page, to: number) =>
  video(page).evaluate(
    (v: HTMLVideoElement, at) =>
      new Promise<void>((resolve) => {
        v.addEventListener('seeked', () => resolve(), { once: true });
        v.currentTime = at;
      }),
    to,
  );
async function playUntil(page: Page, seconds: number) {
  await play(page);
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(seconds);
}
const setPosition = (request: APIRequestContext, id: string, position: number) =>
  request.post(`/api/progress/${id}`, { data: { position, duration: 8 } });

test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ request }) => {
  for (const id of [TEIL_1, TEIL_2, TEIL_3, TEIL_4]) {
    await request.put(`/api/watched/${id}`, { data: { watched: false } });
  }
});
// Speichern beim Verlassen noch im Test abschließen, sonst überschreibt es das Zurücksetzen des nächsten Tests.
test.afterEach(({ page }) => page.goto('about:blank', { waitUntil: 'networkidle' }));

test.afterAll(async ({ request }) => {
  for (const id of [TEIL_1, TEIL_2, TEIL_3, TEIL_4]) {
    await request.put(`/api/watched/${id}`, { data: { watched: false } });
  }
});

test.describe('ipad-hoch', () => {
  test.skip(() => !onDevice('ipad-hoch'));

  test('Teil 1 bei 2 s pausiert: Weiterschauen zeigt „noch 0:06“, Tap setzt fort', async ({
    page,
  }) => {
    await page.goto(`/video/${TEIL_1}`);
    // Abspielen und Pausieren träfe nicht genau 2 s: ab 3 s startet der 8-s-Clip wieder bei 0.
    const saved = page.waitForResponse(isSave(2));
    await seek(page, 2);
    await saved;

    await page.goto('/');
    const card = continueSection(page).locator('[data-slot="card"]', { hasText: 'Teil 1' });
    await expect(card).toContainText('Fortschritt');
    await expect(card).toContainText(/noch 0:0[5-7]/);

    await card.locator('[data-slot="thumb"]').tap();
    await expect(page).toHaveURL(`/video/${TEIL_1}`);
    await expect.poll(() => time(page)).toBeGreaterThanOrEqual(1.5);
    expect(await time(page)).toBeLessThanOrEqual(3.5);
  });

  test('Teil 2 bis Ende: Häkchen, Kapitelzähler 1/4, nicht in Weiterschauen', async ({ page }) => {
    await page.goto(`/video/${TEIL_2}`);
    const saved = page.waitForResponse(isSave(7.5));
    await play(page);
    await saved;

    await page.goto(`/kurs/${catalogId('02 Fortschritt')}`);
    await expect(row(page, 'Teil 2').getByLabel('gesehen', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3 })).toContainText('1/4');

    await page.goto('/');
    await expect(continueSection(page)).toHaveCount(0);
  });

  test('Toggle bei Teil 3 ohne Navigation, Fortsetzen öffnet begonnenes Teil 1', async ({
    page,
    request,
  }) => {
    await setPosition(request, TEIL_1, 3);
    const course = `/kurs/${catalogId('02 Fortschritt')}`;
    await page.goto(course);
    const toggle = row(page, 'Teil 3').getByRole('button', { name: 'Gesehen' });
    const counter = page.getByRole('heading', { level: 3 });
    await expect(counter).toContainText('0/4');

    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(counter).toContainText('1/4');
    await expect(page).toHaveURL(course);

    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(counter).toContainText('0/4');

    await page.getByRole('link', { name: 'Fortsetzen' }).tap();
    await expect(page).toHaveURL(`/video/${TEIL_1}`);
  });

  test('pagehide/Verlassen des Players speichert die Position', async ({ page }) => {
    await page.goto(`/video/${TEIL_1}`);
    await playUntil(page, 3);
    await page
      .getByRole('navigation', { name: 'breadcrumb' })
      .getByRole('link', { name: 'Fortschritt' })
      .tap();

    await expect(page).toHaveURL(/\/kurs\//);
    await expect(row(page, 'Teil 1').getByRole('progressbar')).toBeVisible();
  });
});

test('ipad-quer: Switch „Gesehen“ im Player, danach Start bei 0', async ({ page, request }) => {
  test.skip(!onDevice('ipad-quer'));
  await setPosition(request, TEIL_4, 2);
  await page.goto(`/video/${TEIL_4}`);
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(1.5);

  const saved = page.waitForResponse((r) => r.url().includes('/api/watched/'));
  await page.getByRole('switch', { name: 'Gesehen' }).tap();
  await saved;
  await expect(page.getByRole('switch', { name: 'Gesehen' })).toBeChecked();

  await page.goto(`/kurs/${catalogId('02 Fortschritt')}`);
  await expect(row(page, 'Teil 4').getByLabel('gesehen', { exact: true })).toBeVisible();

  await page.goto(`/video/${TEIL_4}`);
  await expect.poll(() => ready(page)).toBeGreaterThanOrEqual(1);
  expect(await time(page)).toBe(0);
});

test('ipad-quer: „Gesehen“ im Player aus nach Ansehen: Position 0, nicht in Weiterschauen', async ({
  page,
}) => {
  test.skip(!onDevice('ipad-quer'));
  await page.goto(`/video/${TEIL_4}`);
  const ended = page.waitForResponse(isSave(7.5));
  await play(page);
  await ended;
  // Ein Save kurz vor dem Ende erfüllt isSave(7.5) schon; erst am echten Ende steht das Element still.
  await expect
    .poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.ended))
    .toBe(true);
  const watched = page.getByRole('switch', { name: 'Gesehen' });
  await expect(watched).toBeChecked();

  const saved = page.waitForResponse((r) => r.url().includes('/api/watched/'));
  await watched.tap();
  await saved;
  await expect(watched).not.toBeChecked();
  await expect
    .poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => [v.paused, v.currentTime]))
    .toEqual([true, 0]);

  await page
    .getByRole('navigation', { name: 'breadcrumb' })
    .getByRole('link', { name: 'Fortschritt' })
    .tap();
  await expect(page).toHaveURL(/\/kurs\//);
  await expect(row(page, 'Teil 4').getByLabel('gesehen', { exact: true })).toHaveCount(0);
  await expect(row(page, 'Teil 4').getByRole('progressbar')).toHaveCount(0);

  await page.goto('/');
  await expect(
    continueSection(page).locator('[data-slot="card"]', { hasText: 'Teil 4' }),
  ).toHaveCount(0);
});

test('iphone: Weiterschauen zeigt Teil 3 einspaltig', async ({ page }) => {
  test.skip(!onDevice('iphone'));
  await page.goto(`/video/${TEIL_3}`);
  await playUntil(page, 3);
  const saved = page.waitForResponse(isSave(3));
  await pause(page);
  await saved;

  await page.goto('/');
  const section = continueSection(page);
  await expect(section.locator('[data-slot="card"]', { hasText: 'Teil 3' })).toBeVisible();
  const columns = await section
    .locator('[data-slot="card"]')
    .first()
    .evaluate(
      (el) =>
        getComputedStyle(el.closest('a')!.parentElement!).gridTemplateColumns.split(' ').length,
    );
  expect(columns).toBe(1);
});
