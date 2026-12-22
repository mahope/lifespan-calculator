// Response headers from the Caddyfile, and a check in a real browser that the report-only CSP does not
// report anything the site itself does. Third parties are stubbed by the fixture, so this cannot tell what
// live AdSense loads after its first script.
import { test, expect, submitCalculator } from './fixtures.js';

const BASE_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'geolocation=(), camera=(), microphone=(), payment=(), usb=()',
};

/** Collects every CSP violation in every frame of the page. */
async function watchViolations(page) {
  const violations = [];
  await page.exposeFunction('__cspViolation', (v) => violations.push(v));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspViolation(`${e.effectiveDirective} ${e.blockedURI} on ${location.pathname}`);
    });
  });
  return violations;
}

test.describe('response headers', () => {
  // Node-side requests do not use the browser's host mapping, so talk to the server directly.
  test.use({ baseURL: `http://127.0.0.1:${process.env.E2E_PORT}` });

  test('every response carries the security headers and a report-only CSP, errors too', async ({ request }) => {
    for (const url of ['/', '/embed', '/sw.js', '/manifest.webmanifest', '/robots.txt', '/xyz', '/_astro/findes-ikke.js']) {
      const headers = (await request.get(url)).headers();
      expect(headers, url).toMatchObject(BASE_HEADERS);
      const csp = headers['content-security-policy-report-only'];
      expect(csp, url).toContain("default-src 'self'");
      expect(csp, url).not.toMatch(/report-uri|report-to/);
      // Not enforced: the only enforced policy is the framing rule on /embed.
      expect(headers['content-security-policy'], url).toBe(url === '/embed' ? 'frame-ancestors *' : undefined);
    }
  });
});

test.describe('report-only CSP', () => {
  test('the listener sees a resource outside the policy', async ({ session }) => {
    const { page } = session;
    const violations = await watchViolations(page);
    await page.goto('/dodsalder-calculator');
    await page.evaluate(() => {
      const s = document.createElement('script');
      s.src = 'https://not-allowed.example/x.js';
      document.head.appendChild(s);
    });
    await expect.poll(() => violations).toEqual(['script-src-elem https://not-allowed.example/x.js on /dodsalder-calculator']);
  });

  test('no violations: pages, calculator, image download and widget', async ({ session }) => {
    const { page, rec } = session;
    const violations = await watchViolations(page);
    for (const url of ['/dodsalder-calculator', '/pensionsalder', '/embed', '/embed-levetidsberegner', '/privatlivspolitik', '/xyz']) {
      await page.goto(url, { waitUntil: 'networkidle' });
    }

    await submitCalculator(page, { age: 40, gender: 'male' });
    await page.getByRole('button', { name: 'Del resultater' }).click();
    // The download is an <a download> on a data: URL; the suite does not accept downloads, so wait for the click.
    await page.evaluate(() => {
      HTMLAnchorElement.prototype.click = function () {
        if (this.download) window.__downloaded = this.href.slice(0, 22);
      };
    });
    await page.getByRole('button', { name: /Download/ }).click();
    await expect.poll(() => page.evaluate(() => window.__downloaded)).toBe('data:image/png;base64,');

    // The analytics page view went out, so connect-src was exercised.
    expect(rec.events.length).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });
});
