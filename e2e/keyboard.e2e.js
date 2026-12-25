// The calculator and the share dialog used with the keyboard only (#85).
import { test, expect } from './fixtures.js';

const focusedName = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.textContent.trim().slice(0, 40);
  });

/** Tabs from the mode choice to the age field and types the age; leaves focus in the field. */
async function fillAgeByKeyboard(page) {
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.getByRole('radio', { name: 'Simpel' }).focus();
  const order = [await focusedName(page)];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    order.push(await focusedName(page));
  }
  expect(order).toEqual(['Simpel', 'Avanceret', 'Alder', 'Fødselsdato', 'Din alder:']);
  await page.keyboard.type('40');
}

const resultHeading = (page) => page.getByRole('heading', { name: 'Din resterende tid' });

test('form: Tab follows the visual order and Enter on the button shows the result with focus on its heading', async ({ session: { page } }) => {
  await fillAgeByKeyboard(page);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Mand', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Kvinde', exact: true })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('radio', { name: 'Kvinde', exact: true })).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Beregn levetid' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(resultHeading(page)).toBeFocused();
});

test('form: Enter in the age field submits once the sex is chosen', async ({ session: { page } }) => {
  await fillAgeByKeyboard(page);
  // The submit button is disabled until the form is complete, so Enter does nothing yet.
  await page.keyboard.press('Enter');
  await expect(resultHeading(page)).toHaveCount(0);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(resultHeading(page)).toBeFocused();
});

async function openShareDialog(page) {
  await fillAgeByKeyboard(page);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(resultHeading(page)).toBeFocused();
  const opener = page.getByRole('button', { name: 'Del resultater' });
  await opener.focus();
  await page.keyboard.press('Enter');
  return { opener, dialog: page.getByRole('dialog', { name: 'Del dine resultater' }) };
}

test('share dialog: focus moves in, Tab wraps both ways, Escape closes and focus returns to the button', async ({ session: { page } }) => {
  const { opener, dialog } = await openShareDialog(page);
  await expect(dialog).toBeVisible();
  const first = dialog.getByRole('button', { name: 'Luk' });
  const last = dialog.getByRole('button', { name: 'Download billede' });
  await expect(first).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(last).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  // A full round never leaves the dialog.
  const count = await dialog.getByRole('button').count();
  for (let i = 0; i < count; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((d) => d.contains(document.activeElement)), `Tab ${i + 1}`).toBe(true);
  }
  await expect(first).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();

  // It opens again, and the close button returns focus too.
  await page.keyboard.press('Enter');
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('share dialog: downloading the image with the keyboard keeps focus on the button', async ({ session: { page, rec } }) => {
  const { dialog } = await openShareDialog(page);
  // Hold the image library, so the busy state lasts until it is released.
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/_astro/*.js', async (route) => {
    await held;
    await route.continue();
  });

  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Download billede' })).toBeFocused();
  await page.keyboard.press('Enter');
  const busy = dialog.getByRole('button', { name: 'Genererer...' });
  await expect(busy).toBeFocused();
  await expect(busy).toHaveAttribute('aria-disabled', 'true');
  // A second Enter while busy starts nothing, and Tab still wraps inside the dialog.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Luk' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(busy).toBeFocused();

  release();
  await expect(dialog.getByRole('button', { name: 'Download billede' })).toBeFocused();
  // One event per finished image; the wait gives a wrongly started second one time to show up.
  await page.waitForTimeout(500);
  expect(rec.events.filter((e) => e.n === 'Share')).toHaveLength(1);
});

test('share dialog: a drag that starts inside and ends outside does not close it', async ({ session: { page } }) => {
  const { dialog } = await openShareDialog(page);
  const box = await dialog.getByText('Mine levetidsresultater').boundingBox();
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(5, 5, { steps: 5 });
  await page.mouse.up();
  await expect(dialog).toBeVisible();
});

test('share dialog: a click outside closes it, a click inside does not', async ({ session: { page } }) => {
  const { dialog } = await openShareDialog(page);
  await dialog.getByText('Mine levetidsresultater').click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toHaveCount(0);
});
