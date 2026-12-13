import { test as base, type Page } from '@playwright/test';

export { expect } from '@playwright/test';

/** Gerät des Projekts; `<gerät>-allein` zählt mit. */
export const onDevice = (name: string) => base.info().project.name.startsWith(name);

/**
 * Verlässt die Seite nach jedem Test und wartet auf Netzwerkruhe: Das Speichern beim Verlassen
 * einer Videoseite überschriebe sonst das Zurücksetzen des nächsten Tests.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    await provide(page);
    await page.goto('about:blank', { waitUntil: 'networkidle' });
  },
});

/** Video stumm abspielen und kurz vor das Ende springen. */
export async function playToEnd(page: Page, id: string) {
  await page.goto(`/video/${id}`);
  await page.locator('video').evaluate(async (v: HTMLVideoElement) => {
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
