import { expect, test } from '@playwright/test';
import { signMediaUrl } from '../../lib/auth/mediaUrl';

test.skip(() => test.info().project.name !== 'iphone', 'Abspielverhalten nur auf dem iPhone');

test('Video spielt über die signierte Adresse; Sprung fordert neuen Range-Request', async ({
  page,
}) => {
  process.env.MEDIA_SECRET = process.env.E2E_MEDIA_SECRET;
  const src = signMediaUrl(
    'media',
    '01 Grundlagen/02 Vertiefung/01 Lang.mp4',
    Math.floor(Date.now() / 1000),
  );
  const ranges: number[] = [];
  page.on('request', async (request) => {
    if (!request.url().includes('/media/')) return;
    const start = /^bytes=(\d+)-/.exec((await request.allHeaders())['range'] ?? '')?.[1];
    if (start) ranges.push(Number(start));
  });

  await page.goto('/');
  await page.evaluate((url) => {
    const video = document.createElement('video');
    video.id = 'film';
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    document.body.append(video);
  }, src);
  const video = page.locator('#film');

  // Außerhalb des Sichtbereichs (lange Startseite) läuft die Wiedergabe im Browser nicht an.
  await video.scrollIntoViewIfNeeded();
  await video.evaluate((v: HTMLVideoElement) => v.play());
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0);

  const before = ranges.length;
  await video.evaluate((v: HTMLVideoElement) => {
    v.currentTime = 60;
  });
  await expect.poll(() => ranges.length).toBeGreaterThan(before);
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 20_000 })
    .toBeGreaterThanOrEqual(3);
  expect(await video.evaluate((v: HTMLVideoElement) => v.error)).toBeNull();
});
