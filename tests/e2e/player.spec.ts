import { expect, test, type Locator, type Page } from '@playwright/test';
import { catalogId } from '../../lib/catalog/ids';

const onDevice = (name: string) => test.info().project.name === name;
const BASE = '01 Grundlagen';
const idOf = (chapter: string, file: string) => catalogId(`${BASE}/${chapter}/${file}.mp4`);
const LANG = idOf('02 Vertiefung', '01 Lang');
const OVERVIEW = idOf('01 Einstieg', '02 Überblick');
const GREETING = idOf('01 Einstieg', '01 Begrüßung');
const AC3 = idOf('02 Vertiefung', '03 Ton AC3');
const BONUS = idOf('02 Vertiefung', 'Bonus');
const KURZ = catalogId('02 Fortschritt/01 Kapitel/01 Teil 1.mp4');
const KURZ_2 = catalogId('02 Fortschritt/01 Kapitel/02 Teil 2.mp4');

// Gespeicherter Fortschritt würde Tests über Läufe und parallele Tests hinweg beeinflussen.
test.beforeEach(async ({ page, request }) => {
  await page.route('**/api/progress/**', (route) => route.fulfill({ status: 204 }));
  for (const id of [LANG, OVERVIEW, GREETING, BONUS]) {
    await request.put(`/api/watched/${id}`, { data: { watched: false } });
  }
});

// Das Verlassen beim Schließen der Seite sendet sonst ungestubbt die Position und stört parallele Fortschrittstests.
test.afterEach(({ page }) => page.goto('about:blank'));

const video = (page: Page) => page.locator('video');
const time = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => v.currentTime);
const rate = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => v.playbackRate);
const seek = (page: Page, t: number) =>
  video(page).evaluate(async (v: HTMLVideoElement, to) => {
    v.muted = true;
    await new Promise<void>((resolve) => {
      v.addEventListener('seeked', () => resolve(), { once: true });
      v.currentTime = to;
    });
  }, t);
const tempo = (page: Page) => page.getByRole('combobox', { name: 'Tempo' });
const pick = async (page: Page, label: string) => {
  await tempo(page).tap();
  await page.getByRole('option', { name: label }).tap();
};
const heading = (page: Page) => page.getByRole('heading', { level: 2 });
const outlineRow = (page: Page, title: string): Locator =>
  page.locator('[data-slot="video-row"]', { hasText: title });

test.describe('Wiedergabe', () => {
  test('Lang: native Controls, Attribute, Wiedergabe, Layout, kein seitliches Scrollen', async ({
    page,
  }) => {
    await page.goto(`/video/${LANG}`);
    const v = video(page);
    await expect(v).toHaveAttribute('controls', '');
    await expect(v).toHaveAttribute('playsinline', '');
    await expect(v).toHaveAttribute('x-webkit-airplay', 'allow');
    await expect(v).toHaveAttribute('src', /01%20Lang\.mp4\?e=/);
    await expect(page.getByRole('navigation', { name: 'breadcrumb' })).toContainText(
      'KurseGrundlagenLang',
    );
    await expect(heading(page)).toHaveText('Lang');

    await v.evaluate((el: HTMLVideoElement) => {
      el.muted = true;
      return el.play();
    });
    await expect.poll(() => time(page)).toBeGreaterThan(0);

    const bar = await page.getByRole('button', { name: '+10 s' }).boundingBox();
    const outline = await outlineRow(page, 'Begrüßung').boundingBox();
    const film = (await v.boundingBox())!;
    if (onDevice('ipad-quer')) {
      expect(outline!.x).toBeGreaterThan(film.x + film.width - 1);
    } else {
      expect(outline!.y).toBeGreaterThan(bar!.y);
    }
    const scroll = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scroll.scrollWidth).toBeLessThanOrEqual(scroll.clientWidth);
  });

  test('Leistenbedienung ≥ 44 px', async ({ page }) => {
    await page.goto(`/video/${LANG}`);
    for (const name of ['−10 s', '+10 s', 'Weiter']) {
      const box = (await page.getByRole('button', { name }).boundingBox())!;
      expect(box.width, name).toBeGreaterThanOrEqual(44);
      expect(box.height, name).toBeGreaterThanOrEqual(44);
    }
    const box = (await tempo(page).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  });

  test('Breadcrumb-Links und Schalter „Gesehen“ haben ≥ 44 × 44 px Tippfläche', async ({
    page,
  }) => {
    const boxesOf = async (links: Locator) =>
      Promise.all((await links.all()).map((link) => link.boundingBox()));
    // Ohne die aktuelle Seite (BreadcrumbPage hat ebenfalls role=link, ist aber nicht bedienbar).
    const crumbs = page.getByRole('navigation', { name: 'breadcrumb' }).locator('a');

    await page.goto(`/kurs/${catalogId(BASE)}`);
    const onCourse = await boxesOf(crumbs);
    await page.goto(`/video/${LANG}`);
    const onPlayer = await boxesOf(crumbs);
    const watched = page.getByRole('switch', { name: 'Gesehen' });
    const area = (await watched.boundingBox())!;
    for (const box of [...onCourse, ...onPlayer, area]) {
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('+10 s auf dem 8-s-Video bleibt auf der Dauer begrenzt', async ({ page }) => {
    await page.goto(`/video/${KURZ}`);
    await page.getByRole('button', { name: '+10 s' }).tap();
    await page.waitForTimeout(500);
    expect(await time(page)).toBeCloseTo(8, 0);
  });

  test('iPhone: +10 s und Tempo', async ({ page }) => {
    test.skip(!onDevice('iphone'));
    await page.goto(`/video/${LANG}`);
    await seek(page, 20);
    await page.getByRole('button', { name: '+10 s' }).tap();
    expect(await time(page)).toBeCloseTo(30, 0);

    await pick(page, '1,5×');
    await expect.poll(() => rate(page)).toBe(1.5);
    await pick(page, '1×');
    await expect.poll(() => rate(page)).toBe(1);
  });
});

test.describe('ipad-hoch', () => {
  test.skip(() => !onDevice('ipad-hoch'));

  test('±10 s mit Begrenzung und Range-Request nach dem Sprung', async ({ page }) => {
    const ranges: number[] = [];
    page.on('request', async (request) => {
      if (!request.url().includes('/media/')) return;
      const start = /^bytes=(\d+)-/.exec((await request.allHeaders())['range'] ?? '')?.[1];
      if (start) ranges.push(Number(start));
    });
    await page.goto(`/video/${LANG}`);
    await seek(page, 20);
    await page.getByRole('button', { name: '+10 s' }).tap();
    expect(await time(page)).toBeCloseTo(30, 0);
    await expect.poll(() => ranges.filter((s) => s > 0).length).toBeGreaterThan(0);

    const back = page.getByRole('button', { name: '−10 s' });
    await back.tap();
    await back.tap();
    expect(await time(page)).toBeCloseTo(10, 0);

    await seek(page, 5);
    await back.tap();
    expect(await time(page)).toBe(0);
  });

  test('Videowechsel speichert die Position nur unter der ID des alten Videos', async ({
    page,
  }) => {
    await page.goto(`/video/${KURZ}`);
    // Mit bekannter Dauer speichert der Cleanup; ohne den Eingriff maskiert das neue `src` den Fehler.
    await video(page).evaluate((v) => Object.defineProperty(v, 'duration', { get: () => 8 }));
    const posted: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/api/progress/')) posted.push(r.url());
    });
    await outlineRow(page, 'Teil 2').tap();
    await expect(heading(page)).toHaveText('Teil 2');
    await page.waitForTimeout(500);
    expect(posted.filter((url) => url.includes(KURZ_2))).toEqual([]);
    expect(posted.filter((url) => url.includes(KURZ)).length).toBeGreaterThan(0);
  });

  test('abgelehntes play() beim Videowechsel bleibt kein unbehandelter Fehler', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`/video/${KURZ}`);
    await video(page).evaluate((v: HTMLVideoElement) => {
      Object.defineProperty(v, 'paused', { get: () => false });
      v.play = () => Promise.reject(new Error('play abgelehnt'));
    });
    await outlineRow(page, 'Teil 2').tap();
    await expect(heading(page)).toHaveText('Teil 2');
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });

  test.describe('Tempo', () => {
    test.describe.configure({ mode: 'serial' });

    test('gilt sofort, nach Neuladen und nach „Weiter“', async ({ page }) => {
      try {
        await page.goto(`/video/${OVERVIEW}`);
        await pick(page, '2×');
        await expect.poll(() => rate(page)).toBe(2);

        await page.reload();
        await expect(tempo(page)).toHaveText('2×');
        await expect.poll(() => rate(page)).toBe(2);

        await page.getByRole('button', { name: 'Weiter' }).tap();
        await expect(heading(page)).toHaveText('Lang');
        await expect.poll(() => rate(page)).toBe(2);
      } finally {
        await page.goto(`/video/${OVERVIEW}`);
        await pick(page, '1×');
        await expect(tempo(page)).toHaveText('1×');
      }
    });
  });

  test('Weiter und Kursinhalt tauschen die Quelle im selben Video-Element', async ({ page }) => {
    await page.goto(`/video/${OVERVIEW}`);
    const v = video(page);
    await v.evaluate((el) => el.setAttribute('data-marker', 'same'));
    const before = await v.getAttribute('src');

    await page.getByRole('button', { name: 'Weiter' }).tap();
    await expect(page).toHaveURL(`/video/${LANG}`);
    await expect(heading(page)).toHaveText('Lang');
    await expect(v).toHaveAttribute('data-marker', 'same');
    await expect(v).not.toHaveAttribute('src', before!);
    await expect(v).toHaveAttribute('src', /01%20Lang\.mp4\?e=/);
    await expect(outlineRow(page, 'Lang')).toHaveAttribute('aria-current', 'true');

    await outlineRow(page, 'Begrüßung').tap();
    await expect(page).toHaveURL(`/video/${GREETING}`);
    await expect(heading(page)).toHaveText('Begrüßung');
    await expect(v).toHaveAttribute('data-marker', 'same');

    const ac3 = outlineRow(page, 'Ton AC3');
    const box = (await ac3.boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page).toHaveURL(`/video/${GREETING}`);
  });

  test('Letztes Video: Weiter deaktiviert; nicht abspielbar: Alert; unbekannt: 404', async ({
    page,
  }) => {
    await page.goto(`/video/${BONUS}`);
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeDisabled();

    await page.goto(`/video/${AC3}`);
    await expect(page.locator('[data-slot="alert"]')).toContainText('ac3');
    await expect(video(page)).toHaveCount(0);

    const response = await page.goto('/video/unbekannt');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Video nicht gefunden' })).toBeVisible();
    await expect(video(page)).toHaveCount(0);
  });
});
