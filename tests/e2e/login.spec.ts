import { expect, type Page, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { E2E_PASSWORD } from './auth';

test.use({ storageState: { cookies: [], origins: [] } });

const passwordField = (page: Page) => page.getByLabel('Passwort');
const submit = (page: Page) => page.getByRole('button', { name: 'Anmelden' });
// Tap in die Ecke des Buttons, nicht auf die Beschriftung
const tapCorner = { position: { x: 6, y: 6 } };

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test('Anmelden mit falschem und richtigem Passwort, dann Abmelden', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login\?next=%2F$/);
  await expect(passwordField(page)).toBeFocused();

  await passwordField(page).fill('falsch');
  await submit(page).tap(tapCorner);
  await expect(page.getByRole('alert').filter({ hasText: 'Passwort falsch' })).toBeVisible();
  await expectNoHorizontalScroll(page);
  const shots = process.env.E2E_SCREENSHOT_DIR;
  if (shots) {
    mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: path.join(shots, `login-${testInfo.project.name}.png`) });
  }

  const box = await submit(page).boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);

  await passwordField(page).fill(E2E_PASSWORD);
  await submit(page).tap(tapCorner);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Videoportal' })).toBeVisible();

  // iPhone: „Abmelden“ liegt im Menü der Kopfzeile.
  const iphone = testInfo.project.name === 'iphone';
  if (iphone) await page.getByRole('button', { name: 'Menü' }).tap();
  const logout = page.getByRole(iphone ? 'menuitem' : 'button', { name: 'Abmelden' });
  const logoutBox = await logout.boundingBox();
  expect(logoutBox?.height).toBeGreaterThanOrEqual(44);
  expect(logoutBox?.width).toBeGreaterThanOrEqual(44);
  await logout.tap(tapCorner);
  await expect(page).toHaveURL(/\/login/);

  await page.goto('/');
  await expect(page).toHaveURL(/\/login\?next=%2F$/);
});

test('nach Anmeldung landet man auf der ursprünglich geöffneten Seite', async ({ page }) => {
  await page.goto('/kurs/xyz');
  await expect(page).toHaveURL(/\/login\?next=%2Fkurs%2Fxyz$/);

  await passwordField(page).fill(E2E_PASSWORD);
  await passwordField(page).press('Enter');

  await expect(page).toHaveURL(/\/kurs\/xyz$/);
});

test('Glaskarte mittig, Feld ≥ 44 px, Fehler als Alert, Hinweis zur Anmeldedauer', async ({
  page,
}) => {
  await page.goto('/login');
  const card = page.locator('[data-slot="card"]');
  const box = (await card.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThanOrEqual(2);
  expect(box.width).toBeLessThanOrEqual(400);
  await expect(card.getByText('Mit Passwort anmelden')).toBeVisible();
  expect((await passwordField(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(card.getByText('Du bleibst ein Jahr angemeldet.')).toBeVisible();

  await passwordField(page).fill('falsch');
  await submit(page).tap(tapCorner);
  await expect(card.getByRole('alert').filter({ hasText: 'Passwort falsch' })).toBeVisible();
});
