// The sign-up form, filled in the way a young person would, with and without scripts, on its hidden copy
// (/kurs/forhandsvisning/pamelding/, always built; /kurs/pamelding/ is built only while a course can be joined, and is the same
// form). Cloudflare's tool on the Mac (and on GitHub) only pretends to send: the e-mail is printed in its log, and nothing leaves
// the machine. The rules for each field are tested on their own in src/lib/pamelding.test.ts.
import { test, expect, type Page } from '@playwright/test';

const FORM = '/kurs/forhandsvisning/pamelding/';
const year = new Date().getFullYear();
const fillIn = async (page: Page, born: number) => {
  await page.getByLabel('Fornavn').fill('Test');
  await page.getByLabel('Etternavn').fill('Testesen');
  await page.getByLabel('Dag').fill('1');
  await page.getByLabel('Måned').fill('1');
  await page.getByLabel('År').fill(String(born));
  await page.getByLabel('Adresse', { exact: true }).fill('Testveien 1, 4836 Arendal');
  await page.getByLabel('Telefonnummer', { exact: true }).fill('900 00 000');
  await page.getByLabel('E-postadresse').fill('test@eksempel.no');
  await page.getByLabel('Jeg har lest og godtar retningslinjene.').check();
  await page.getByLabel('Nei', { exact: true }).check();
};

test('an adult\'s sign-up is sent, and they are thanked', async ({ page }) => {
  await page.goto(FORM);
  await fillIn(page, year - 19);
  await expect(page.getByLabel('Jeg er foresatt, og jeg har lest og godtar det samme.')).toBeHidden();   // only under 18
  await page.getByRole('button', { name: 'Send påmelding' }).click();
  await expect(page).toHaveURL(/\/kurs\/pamelding\/takk\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Takk!');
});

test('under 18, a guardian is asked for, and nothing is sent without one', async ({ page }) => {
  await page.goto(FORM);
  await fillIn(page, year - 14);
  await expect(page.getByText('Du er under 18 år, så vi trenger en foresatt.')).toBeVisible();
  await page.getByRole('button', { name: 'Send påmelding' }).click();
  await expect(page.getByText('Skriv navnet til en foresatt')).toBeVisible();
  await expect(page.getByText('En foresatt må krysse av for at de godtar retningslinjene')).toBeVisible();
  await expect(page.getByLabel('Foresattes navn')).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`${FORM}$`));

  await page.getByLabel('Foresattes navn').fill('Foresatt Testesen');
  await page.getByLabel('Foresattes telefonnummer').fill('900 00 001');
  await page.getByLabel('Jeg er foresatt, og jeg har lest og godtar det samme.').check();
  await page.getByRole('button', { name: 'Send påmelding' }).click();
  await expect(page).toHaveURL(/\/kurs\/pamelding\/takk\/$/);
});

test('an empty form gets messages in Norwegian, and nothing is sent', async ({ page }) => {
  await page.goto(FORM);
  await page.getByRole('button', { name: 'Send påmelding' }).click();
  await expect(page.getByText('Skriv fornavnet ditt')).toBeVisible();
  await expect(page.getByText('Skriv en gyldig fødselsdato, for eksempel 27 3 2011')).toBeVisible();
  await expect(page.getByText('Svar ja eller nei på bilder og film')).toBeVisible();
  await expect(page.getByLabel('Fornavn')).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`${FORM}$`));
});

test.describe('with scripts off', () => {
  test.use({ javaScriptEnabled: false });
  test('the form still works, and the guardian\'s tick is there to tick', async ({ page }) => {
    await page.goto(FORM);
    await fillIn(page, year - 19);
    await expect(page.getByLabel('Jeg er foresatt, og jeg har lest og godtar det samme.')).toBeVisible();
    await page.getByRole('button', { name: 'Send påmelding' }).click();
    await expect(page).toHaveURL(/\/kurs\/pamelding\/takk\/$/);
  });
  test('the server turns away someone under 18 without a guardian, and says why', async ({ page }) => {
    await page.goto(FORM);
    await fillIn(page, year - 14);
    await page.getByRole('button', { name: 'Send påmelding' }).click();
    await expect(page).toHaveURL(/\/kurs\/pamelding\/ikke-sendt\/$/);
    await expect(page.getByText('må navnet og telefonnummeret til en foresatt være med')).toBeVisible();
  });
});

test('the trap for robots is out of reach for people', async ({ page }) => {
  await page.goto(FORM);
  await expect(page.getByRole('textbox', { name: 'Ikke fyll ut dette feltet' })).toHaveCount(0);
  expect((await page.locator('#nettside').boundingBox())!.x).toBeLessThan(0);
});

test('opening the form\'s sending address leads to the form\'s address', async ({ page }) => {
  await page.goto('/skjema/pamelding');
  await expect(page).toHaveURL(/\/kurs\/pamelding\/$/);
});
