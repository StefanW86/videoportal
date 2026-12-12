import { expect, test, type Page } from '@playwright/test';
import { catalogId } from '../../lib/catalog/ids';

const onDevice = (name: string) => test.info().project.name === name;
const ENDE = catalogId('03 Autoplay/01 A/01 Ende.mp4');
const ANFANG = catalogId('03 Autoplay/02 B/01 Anfang.mp4');

const video = (page: Page) => page.locator('video');
const time = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => v.currentTime);
const rateOf = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => v.playbackRate);
const overlay = (page: Page) => page.locator('[data-slot="alert"]');

/** Video stumm abspielen und kurz vor das Ende springen. */
async function playToEnd(page: Page, id: string) {
  await page.goto(`/video/${id}`);
  await video(page).evaluate(async (v: HTMLVideoElement) => {
    v.muted = true;
    if (v.readyState < 1)
      await new Promise((r) => v.addEventListener('loadedmetadata', r, { once: true }));
    // Ein Start während des Sprungs lässt WebKit bei 1,5× gelegentlich am Videoende stehen.
    await new Promise<void>((resolve) => {
      v.addEventListener('seeked', () => resolve(), { once: true });
      v.currentTime = v.duration - 0.5;
    });
    await v.play();
  });
}

test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ request }) => {
  for (const id of [ENDE, ANFANG])
    await request.put(`/api/watched/${id}`, { data: { watched: false } });
});
test.afterAll(async ({ request }) => {
  for (const id of [ENDE, ANFANG])
    await request.put(`/api/watched/${id}`, { data: { watched: false } });
});

test.describe('ipad-hoch', () => {
  test.skip(() => !onDevice('ipad-hoch'));

  test('Ende → Countdown → nach ~5 s spielt „Anfang“ (Kapitelgrenze)', async ({ page }) => {
    await playToEnd(page, ENDE);
    await expect(overlay(page)).toContainText('Nächstes Video in 5 s: Anfang');
    await expect(page.getByRole('heading', { name: 'Anfang' })).toBeVisible({ timeout: 10_000 });
    await expect(page).toHaveURL(new RegExp(`/video/${ANFANG}$`));
    await expect(overlay(page)).toHaveCount(0);
    const t = await time(page);
    await expect.poll(() => time(page)).toBeGreaterThan(t);
  });

  test('„Abbrechen“ im Overlay hat Kontrast ≥ 4,5 : 1', async ({ page }) => {
    await playToEnd(page, ENDE);
    const ratio = await overlay(page)
      .getByRole('button', { name: 'Abbrechen' })
      .evaluate((el) => {
        const rgb = (css: string) => {
          const ctx = document.createElement('canvas').getContext('2d')!;
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
        };
        const luminance = (css: string) => {
          const [r, g, b] = rgb(css).map((c) => {
            const v = c / 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const style = getComputedStyle(el);
        const [a, b] = [luminance(style.color), luminance(style.backgroundColor)].sort(
          (x, y) => y - x,
        );
        return (a + 0.05) / (b + 0.05);
      });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  test('Abbrechen schließt das Overlay, nach 6 s noch auf „Ende“', async ({ page }) => {
    await playToEnd(page, ENDE);
    await overlay(page).getByRole('button', { name: 'Abbrechen' }).tap();
    await expect(overlay(page)).toHaveCount(0);
    await page.waitForTimeout(6000);
    await expect(page.getByRole('heading', { name: 'Ende' })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/video/${ENDE}$`));
  });

  test('Letztes Video: „Kurs abgeschlossen“ mit Link zur Kursübersicht, kein Wechsel', async ({
    page,
  }) => {
    await playToEnd(page, ANFANG);
    await expect(overlay(page)).toContainText('Kurs abgeschlossen');
    await overlay(page).getByRole('link', { name: 'Zur Kursübersicht' }).tap();
    await expect(page).toHaveURL(/\/kurs\/[0-9a-f]+$/);
  });
});

test.describe('ipad-quer', () => {
  test.skip(() => !onDevice('ipad-quer'));

  test('„Jetzt abspielen“ wechselt sofort, Tempo 1,5× bleibt', async ({ page }) => {
    await page.goto(`/video/${ENDE}`);
    await page.getByRole('combobox', { name: 'Tempo' }).tap();
    await page.getByRole('option', { name: '1,5×' }).tap();
    try {
      await playToEnd(page, ENDE);
      await overlay(page).getByRole('button', { name: 'Jetzt abspielen' }).tap();
      await expect(page.getByRole('heading', { name: 'Anfang' })).toBeVisible();
      await expect.poll(() => rateOf(page)).toBe(1.5);
    } finally {
      await page.getByRole('combobox', { name: 'Tempo' }).tap();
      await page.getByRole('option', { name: '1×', exact: true }).tap();
    }
  });
});

test.describe('iphone', () => {
  test.skip(() => !onDevice('iphone'));

  test('Overlay und Buttons (≥ 44 px) im Viewport, „Jetzt abspielen“ → „Anfang“', async ({
    page,
  }) => {
    await playToEnd(page, ENDE);
    await expect(overlay(page)).toBeVisible();
    const viewport = page.viewportSize()!;
    for (const name of ['Abbrechen', 'Jetzt abspielen']) {
      const box = (await overlay(page).getByRole('button', { name }).boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    }
    await overlay(page).getByRole('button', { name: 'Jetzt abspielen' }).tap();
    await expect(page.getByRole('heading', { name: 'Anfang' })).toBeVisible();
  });
});
