import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { OFFLINE_PAGES } from '../scripts/build-sw.mjs';
import { POLICY_ROUTES } from '../scripts/gen-sitemap.mjs';

// Static checks of the serving layer. The real behaviour (status codes, headers, framing) is tested end to end
// against the nginx image in e2e/static-contract.e2e.js and e2e/embed.e2e.js.
const url = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => readFileSync(url(p), 'utf8');
const nginx = read('nginx.conf');

describe('policy pages', () => {
  it('build as Astro pages, with no stale public copy', () => {
    for (const route of POLICY_ROUTES) {
      expect(existsSync(url(`src/pages${route}.astro`))).toBe(true);
      expect(existsSync(url(`public${route}.html`))).toBe(false);
      expect(existsSync(url(`${route.slice(1)}.html`))).toBe(false);
    }
  });

  it('are served at the clean URL (try_files $uri/index.html) and kept offline by the service worker', () => {
    expect(nginx).toContain('try_files $uri/index.html $uri.html $uri =404;');
    expect(OFFLINE_PAGES).toEqual(expect.arrayContaining(POLICY_ROUTES));
  });

  it('are linked from the footer with plain anchors', () => {
    const footer = read('src/components/Footer.jsx');
    expect(footer).toContain('href="/privatlivspolitik"');
    expect(footer).toContain('href="/cookiepolitik"');
  });
});

describe('nginx.conf', () => {
  it('lets only /embed be framed, with noindex', () => {
    expect(nginx).toMatch(
      /map \$request_uri \$frame_options \{\s+~\^\/embed\/\?\(\\\?\|\$\) "";\s+default SAMEORIGIN;/
    );
    expect(nginx).toMatch(
      /map \$request_uri \$framing_csp \{\s+~\^\/embed\/\?\(\\\?\|\$\) "frame-ancestors \*";\s+default "";/
    );
  });

  it('sets every header in the server block: one inside a location would drop the others there', () => {
    expect(nginx.match(/^\tadd_header .* always;$/gm)).toHaveLength(8);
    expect(nginx.match(/^\s*add_header /gm)).toHaveLength(8);
  });

  it('writes no visitor addresses to a log: share links carry the answers in the query string', () => {
    expect(nginx).toMatch(/^\taccess_log off;$/m);
    expect(nginx).toMatch(/^\terror_log \/dev\/stderr crit;$/m);
    expect(nginx.match(/access_log|error_log/g)).toHaveLength(2);
  });

  it('has no SPA fallback: unknown paths get 404.html with status 404', () => {
    expect(nginx).toContain('error_page 404 /404.html;');
    for (const line of nginx.match(/try_files [^\n]*/g)) expect(line).toMatch(/ =404;$/);
  });

  it('serves the health file as text and listens on :3000', () => {
    expect(read('public/api/health').trim()).toBe('ok');
    expect(nginx).toMatch(/^\tlisten 3000;$/m);
    expect(nginx).toContain('location = /api/health { default_type text/plain; }');
  });
});

describe('Dockerfile', () => {
  const docker = read('Dockerfile');
  it('builds with Node 22 and serves with a pinned nginx as a non-root user', () => {
    expect(docker).toMatch(/^FROM node:22-alpine AS build$/m);
    expect(docker).toMatch(/^FROM nginx:\d+\.\d+\.\d+-alpine$/m);
    expect(docker).toMatch(/^USER nginx$/m);
    expect(docker).toMatch(/^COPY nginx\.conf \/etc\/nginx\/conf\.d\/default\.conf$/m);
    expect(docker).toMatch(/^EXPOSE 3000$/m);
  });
  it('uses the same nginx image as the e2e suite and the performance budget', () => {
    const tag = docker.match(/^FROM (nginx:\S+)$/m)[1];
    expect(read('playwright.config.js')).toContain(`const NGINX_IMAGE = '${tag}'`);
    expect(read('scripts/lighthouse-budget.mjs')).toContain(`const NGINX_IMAGE = '${tag}'`);
  });
  it('has a healthcheck on /api/health and curl for Dokploy', () => {
    expect(docker).toMatch(
      /HEALTHCHECK[^\n]*\n\s+CMD curl -fsS http:\/\/127\.0\.0\.1:3000\/api\/health/
    );
    expect(docker).toMatch(/curl --version/);
  });
});
