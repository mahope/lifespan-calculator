// axe on the pages and calculator states a visitor meets, on a phone and a desktop, in light and dark (#85).
// Runs every default rule (WCAG A/AA plus best practice, so content outside a landmark counts) and target-size.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test, expect, submitCalculator } from './fixtures.js';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const PAGES = [
  '/',
  '/hvor-lang-tid-har-jeg-tilbage',
  '/dodsalder-calculator',
  '/levetid-beregner-danmark',
  '/livsstil-og-levetid',
  '/pensionsalder',
  '/embed-levetidsberegner',
  '/embed',
  '/restlevetid',
  '/restlevetid/40-aarig-mand',
  '/forventet-levealder',
  '/forventet-levealder/aarhus',
  '/privatlivspolitik',
  '/cookiepolitik',
  '/findes-ikke', // 404.html
];

/** One line per failing element: rule, selector and, for contrast, the measured colours and ratio. */
async function violations(page) {
  await page.evaluate(AXE);
  return page.evaluate(async () => {
    // The framed widget is a page of its own in PAGES.
    const { violations: found } = await window.axe.run(document, {
      iframes: false,
      rules: { 'target-size': { enabled: true } },
    });
    return found.flatMap((v) =>
      v.nodes.map((n) => {
        const c = n.any.find((x) => x.id === 'color-contrast')?.data;
        return `${v.id} ${n.target.join(' ')}${c ? ` ${c.fgColor} on ${c.bgColor} = ${c.contrastRatio}` : ''}`;
      })
    );
  });
}

/** Links that are the only content of their line or cell (axe exempts them) and are lower than 24 px. */
const lowLinks = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('a')]
      .filter((a) => a.parentElement.textContent.trim() === a.textContent.trim())
      .map((a) => [a.textContent.trim(), a.getClientRects()[0]?.height ?? 0])
      .filter(([, height]) => height > 0 && height < 24)
      .map(([text, height]) => `${text}: ${Math.round(height)} px`)
  );

async function check(page, name) {
  expect.soft(await violations(page), name).toEqual([]);
  expect.soft(await lowLinks(page), `${name}: low links`).toEqual([]);
}

const setTheme = (page, theme) => page.addInitScript((t) => localStorage.setItem('theme', t), theme);

for (const theme of ['light', 'dark']) {
  for (const width of [390, 1440]) {
    test.describe(`${theme}, ${width} px`, () => {
      test.use({ viewport: { width, height: 900 } });

      test('pages have no axe violations', async ({ session: { page } }) => {
        test.setTimeout(120_000);
        await setTheme(page, theme);
        for (const path of PAGES) {
          await page.goto(path === '/embed' ? `/embed?theme=${theme}` : path, { waitUntil: 'networkidle' });
          await check(page, path);
        }
      });

      test('calculator states have no axe violations', async ({ session: { page } }) => {
        test.setTimeout(120_000);
        await setTheme(page, theme);
        await submitCalculator(page, { gender: 'male', birthdate: '1985-06-15' });
        await check(page, 'result');
        await page.getByRole('button', { name: 'Ny beregning' }).click();

        await page.getByRole('radio', { name: 'Avanceret' }).click();
        await page.getByRole('radio', { name: 'Alder', exact: true }).click();
        await page.getByLabel('Din alder:').fill('40');
        await page.getByRole('radio', { name: 'Kvinde', exact: true }).click();
        await check(page, 'advanced form');
        await page.getByRole('button', { name: 'Beregn levetid' }).click();
        await page.getByRole('heading', { name: 'Din resterende tid' }).waitFor();
        await check(page, 'advanced result');

        await page.getByRole('button', { name: 'Del resultater' }).click();
        await page.getByRole('heading', { name: 'Del dine resultater' }).waitFor();
        await check(page, 'share dialog');
      });
    });
  }
}
