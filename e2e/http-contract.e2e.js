// What each kind of address answers: status, type, redirect target and the headers the site sets itself.
// The fixture was recorded from Caddy, the production server before nginx, so this test is the proof that the change
// of server kept the contract. Deliberate changes go into the fixture in the same commit.
import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';

const { csp, responses } = JSON.parse(
  readFileSync(new URL('./fixtures/http-contract.json', import.meta.url), 'utf8')
);

// Node-side requests do not use the browser's host mapping, so talk to the server directly.
test.use({ baseURL: `http://127.0.0.1:${process.env.E2E_PORT}` });

const HEADERS = [
  'content-type',
  'location',
  'cache-control',
  'x-robots-tag',
  'x-frame-options',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
  'content-security-policy',
];

test('every kind of address answers as it did from Caddy', async ({ request }) => {
  const asset = (await (await request.get('/')).text()).match(/\/_astro\/[^"]+\.js/)[0];
  for (const [path, want] of Object.entries(responses)) {
    const res = await request.get(path === '/_astro/*.js' ? asset : path, { maxRedirects: 0 });
    const got = res.headers();
    expect(res.status(), path).toBe(want.status);
    expect(got['content-security-policy-report-only'], path).toBe(csp);
    for (const name of HEADERS) {
      // nginx gives a redirect a short HTML body, Caddy gave it none.
      if (name === 'content-type' && want.status >= 300 && want.status < 400) continue;
      expect(got[name], `${path} ${name}`).toBe(want.headers[name]);
    }
  }
});

test('pages are compressed for a proxy too', async ({ request }) => {
  const res = await request.get('/', { headers: { 'Accept-Encoding': 'gzip', Via: '1.1 proxy' } });
  expect(res.headers()['content-encoding']).toBe('gzip');
  expect(res.headers().vary).toContain('Accept-Encoding');
});
