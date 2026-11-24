// The short form at /neste-kurs/, filled in the way a visitor would, with and without scripts. Cloudflare's tool on the Mac
// (and on GitHub) only pretends to send: the e-mail is printed in its log, and nothing leaves the machine.
// The rules for each field are tested on their own in src/lib/skjema.test.ts.
import { test, expect, type Page } from '@playwright/test';

const fillIn = async (page: Page) => {
  await page.getByLabel('Navn').fill('Test Testesen');
  await page.getByLabel('E-postadresse').fill('test@eksempel.no');
  await page.getByLabel('Noe du lurer på?').fill('Bare en test fra de automatiske sjekkene.');
};

test('the form is sent, and the visitor is thanked', async ({ page }) => {
  await page.goto('/neste-kurs/');
  await fillIn(page);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page).toHaveURL(/\/neste-kurs\/takk\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Takk!');
});

test.describe('with scripts off', () => {
  test.use({ javaScriptEnabled: false });
  test('the form still works', async ({ page }) => {
    await page.goto('/neste-kurs/');
    await fillIn(page);
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page).toHaveURL(/\/neste-kurs\/takk\/$/);
  });
});

test('a field left empty gets a message in Norwegian, and nothing is sent', async ({ page }) => {
  await page.goto('/neste-kurs/');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Skriv navnet ditt')).toBeVisible();
  await expect(page.getByLabel('Navn')).toBeFocused();
  await expect(page).toHaveURL(/\/neste-kurs\/$/);
});

test('the trap for robots is out of reach for people', async ({ page }) => {
  await page.goto('/neste-kurs/');
  // Not in what a screen reader reads (the box is hidden from it), and placed off the screen
  await expect(page.getByRole('textbox', { name: 'Ikke fyll ut dette feltet' })).toHaveCount(0);
  expect((await page.locator('#nettside').boundingBox())!.x).toBeLessThan(0);
});

test('opening the form\'s sending address leads to the form', async ({ page }) => {
  await page.goto('/skjema/neste-kurs');
  await expect(page).toHaveURL(/\/neste-kurs\/$/);
});
