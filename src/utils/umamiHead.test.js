import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';

// Runs the exact inline script from the shared head against a fake window/document, with analytics switched on
// the way layouts/Base.astro does it.
const html = readFileSync(new URL('../layouts/ThirdPartyHead.astro', import.meta.url), 'utf8');
const inline = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('__shareQuery'));
const WEBSITE_ID = 'c76aaeb9-95ce-4470-bd54-aa284789069c';
const TRACKER = 'https://stats.mahoje.dk/s.js';

function load(url = 'https://levetidsberegner.dk/') {
  const u = new URL(url);
  const listeners = {};
  const appended = [];
  const document = {
    currentScript: { dataset: { analytics: TRACKER, analyticsId: WEBSITE_ID } },
    addEventListener: (type, fn, capture) => {
      (listeners[type] ||= []).push({ fn, capture });
    },
    createElement: () => ({ dataset: {} }),
    head: { appendChild: (el) => appended.push(el) },
  };
  const win = {};
  const location = { search: u.search, pathname: u.pathname, hash: u.hash, origin: u.origin, hostname: u.hostname };
  const history = { state: null, replaceState: () => {} };
  new Function('window', 'location', 'history', 'document', inline)(win, location, history, document);
  return { win, listeners, appended };
}

const link = (href) => {
  const u = new URL(href);
  return { protocol: u.protocol, hostname: u.hostname, pathname: u.pathname, href: u.href };
};
const click = (a, type = 'click', button = 0) => ({ type, button, target: { closest: () => a } });

describe('Umami in the shared head', () => {
  it('loads the tracker from stats.mahoje.dk with the website id, the domain and the before-send hook', () => {
    expect(html).toContain(`const analyticsId = '${WEBSITE_ID}'`);
    expect(html).toContain(`const analyticsSrc = '${TRACKER}'`);
    expect(html).toContain('data-analytics-id={analytics ? analyticsId : undefined}');
    const { win, listeners, appended } = load();
    expect(typeof win.umamiBeforeSend).toBe('function');
    expect(win.__umamiExpected).toBe(true);
    listeners.DOMContentLoaded[0].fn();
    expect(appended).toHaveLength(1);
    expect(appended[0].src).toBe(TRACKER);
    expect(appended[0].dataset).toEqual({
      websiteId: WEBSITE_ID,
      domains: 'levetidsberegner.dk',
      beforeSend: 'umamiBeforeSend',
    });
  });

  it('loads nothing on a share link (the scrubber returns before any third-party code)', () => {
    const { win, listeners, appended } = load('https://levetidsberegner.dk/?g=male&a=40');
    expect(win.__shareQuery).toBe('g=male&a=40');
    expect(win.umamiBeforeSend).toBeUndefined();
    expect(win.__umamiExpected).toBeUndefined();
    expect(listeners).toEqual({});
    expect(appended).toEqual([]);
  });

  it('is not left with any trace of the old tracker', () => {
    expect(html).not.toMatch(/plausible|holstjensen/i);
  });
});

describe('umamiBeforeSend', () => {
  const send = (payload) => load().win.umamiBeforeSend('event', payload);

  it('keeps the path and only the campaign tags, never other query parameters or the hash', () => {
    const out = send({ url: '/pensionsalder?g=male&a=40&utm_source=Nyhedsbrev&REF=x&token=SECRET#top' });
    expect(out.url).toBe('/pensionsalder?utm_source=Nyhedsbrev&REF=x');
    expect(JSON.stringify(out)).not.toContain('SECRET');
    expect(send({ url: 'https://levetidsberegner.dk/embed?theme=dark&bg=transparent' }).url).toBe('/embed');
    expect(send({ url: '/' }).url).toBe('/');
  });

  it('reduces a same-site referrer to its path and any other to origin and path', () => {
    expect(send({ url: '/', referrer: '/hvor-lang-tid-har-jeg-tilbage?g=male&a=40' }).referrer).toBe('/hvor-lang-tid-har-jeg-tilbage');
    expect(send({ url: '/', referrer: 'https://levetidsberegner.dk/?token=SECRET' }).referrer).toBe('/');
    expect(send({ url: '/', referrer: 'https://www.google.com/search?q=levetid' }).referrer).toBe('https://www.google.com/search');
    expect('referrer' in send({ url: '/', referrer: 'http://' })).toBe(false);
  });

  it('drops a page view whose URL did not change (Umami also fires on replaceState), but not events', () => {
    const { win } = load();
    expect(win.umamiBeforeSend('event', { url: '/?g=male' })).toBeTruthy();
    expect(win.umamiBeforeSend('event', { url: '/?a=40' })).toBe(false);
    expect(win.umamiBeforeSend('event', { url: '/', name: 'Share Opened' })).toBeTruthy();
    expect(win.umamiBeforeSend('event', { url: '/', name: 'Share Opened' })).toBeTruthy();
    expect(win.umamiBeforeSend('event', { url: '/pensionsalder' })).toBeTruthy();
  });

  it('drops a payload whose URL cannot be parsed', () => {
    expect(load().win.umamiBeforeSend('event', { url: 'http://' })).toBe(false);
  });
});

describe('outbound links and file downloads', () => {
  afterEach(() => vi.useRealTimers());

  it('listens in the capture phase for click and auxclick', () => {
    const { listeners } = load();
    expect(listeners.click.map((l) => l.capture)).toEqual([true]);
    expect(listeners.auxclick.map((l) => l.capture)).toEqual([true]);
  });

  it('reports an external link as "Outbound Link: Click" with its url', () => {
    const { win, listeners } = load();
    win.umami = { track: vi.fn() };
    const href = 'https://www.partner-ads.com/dk/klikbanner.php?partnerid=42553&bannerid=60068&uid=levetidsberegner';
    listeners.click[0].fn(click(link(href)));
    expect(win.umami.track).toHaveBeenCalledTimes(1);
    expect(win.umami.track).toHaveBeenCalledWith('Outbound Link: Click', { url: href });
  });

  it('reports a file link as "File Download", also on the site itself', () => {
    const { win, listeners } = load();
    win.umami = { track: vi.fn() };
    listeners.click[0].fn(click(link('https://levetidsberegner.dk/filer/rapport.pdf')));
    listeners.click[0].fn(click(link('https://example.org/data.csv')));
    expect(win.umami.track.mock.calls).toEqual([
      ['File Download', { url: 'https://levetidsberegner.dk/filer/rapport.pdf' }],
      ['File Download', { url: 'https://example.org/data.csv' }],
    ]);
  });

  it('ignores internal pages, mailto links, other buttons on auxclick and clicks outside a link', () => {
    const { win, listeners } = load();
    win.umami = { track: vi.fn() };
    listeners.click[0].fn(click(link('https://levetidsberegner.dk/pensionsalder')));
    listeners.click[0].fn(click({ protocol: 'mailto:', hostname: '', pathname: 'a@b.dk', href: 'mailto:a@b.dk' }));
    listeners.auxclick[0].fn(click(link('https://example.org/'), 'auxclick', 2));
    listeners.click[0].fn({ type: 'click', target: { closest: () => null } });
    listeners.click[0].fn({ type: 'click', target: null });
    expect(win.umami.track).not.toHaveBeenCalled();
    listeners.auxclick[0].fn(click(link('https://example.org/'), 'auxclick', 1));
    expect(win.umami.track).toHaveBeenCalledTimes(1);
  });

  it('waits for the tracker to load, and never throws without it', () => {
    vi.useFakeTimers();
    const { win, listeners } = load();
    expect(() => listeners.click[0].fn(click(link('https://example.org/')))).not.toThrow();
    win.umami = { track: vi.fn() };
    vi.advanceTimersByTime(500);
    expect(win.umami.track).toHaveBeenCalledWith('Outbound Link: Click', { url: 'https://example.org/' });

    const blocked = load();
    blocked.listeners.click[0].fn(click(link('https://example.org/')));
    vi.advanceTimersByTime(60_000);
    expect(vi.getTimerCount()).toBe(0);
  });
});
