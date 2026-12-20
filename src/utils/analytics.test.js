import { describe, it, expect, vi, afterEach } from 'vitest';
import { EVENTS, track, trackCalculate } from './analytics';

describe('trackCalculate', () => {
  afterEach(() => {
    delete globalThis.window;
  });

  it('sends the event without any props (no user input leaves the browser)', () => {
    const umami = { track: vi.fn() };
    globalThis.window = { umami };
    trackCalculate({ age: 40, gender: 'male', location: 'Denmark', usedBirthdate: false });
    expect(umami.track).toHaveBeenCalledTimes(1);
    expect(umami.track).toHaveBeenCalledWith('Calculate Lifespan');
  });

  it('does nothing when Umami is not loaded', () => {
    globalThis.window = {};
    expect(() => trackCalculate()).not.toThrow();
  });
});

describe('track', () => {
  afterEach(() => {
    delete globalThis.window;
    vi.useRealTimers();
  });

  it('sends whitelisted events with whitelisted props only', () => {
    const umami = { track: vi.fn() };
    globalThis.window = { umami };
    track('Affiliate Click', { program: 'findforsikring', placement: 'result-insurance', age: 42, gender: 'male' });
    expect(umami.track).toHaveBeenCalledWith('Affiliate Click', {
      program: 'findforsikring',
      placement: 'result-insurance',
    });
  });

  it('sends events without props when none are allowed or given', () => {
    const umami = { track: vi.fn() };
    globalThis.window = { umami };
    track('Share Opened', { age: 42 });
    expect(umami.track).toHaveBeenCalledWith('Share Opened');
    track('Result Shown', { mode: 'advanced', birthdate: '1980-01-01' });
    expect(umami.track).toHaveBeenLastCalledWith('Result Shown', { mode: 'advanced' });
  });

  it('drops non-primitive prop values', () => {
    const umami = { track: vi.fn() };
    globalThis.window = { umami };
    track('Share', { method: { age: 40 } });
    expect(umami.track).toHaveBeenCalledWith('Share');
  });

  it('ignores unknown event names', () => {
    const umami = { track: vi.fn() };
    globalThis.window = { umami };
    track('Birthdate Entered', { mode: 'x' });
    expect(umami.track).not.toHaveBeenCalled();
  });

  it('never throws, with or without Umami', () => {
    globalThis.window = {};
    expect(() => track('Result Shown', { mode: 'simple' })).not.toThrow();
    globalThis.window = {
      umami: {
        track: () => {
          throw new Error('boom');
        },
      },
    };
    expect(() => track('Result Shown', { mode: 'simple' })).not.toThrow();
    expect(() => track('Result Shown', null)).not.toThrow();
  });

  it('waits up to 15 s for a tracker that is on its way, then gives up', () => {
    vi.useFakeTimers();
    globalThis.window = { __umamiExpected: true };
    track('Share Opened');
    vi.advanceTimersByTime(2000);
    const umami = { track: vi.fn() };
    globalThis.window.umami = umami;
    vi.advanceTimersByTime(500);
    expect(umami.track).toHaveBeenCalledTimes(1);
    expect(umami.track).toHaveBeenCalledWith('Share Opened');

    // Never loaded (ad blocker): the retries stop after 30 tries, nothing is sent.
    globalThis.window = { __umamiExpected: true };
    track('Share Opened');
    vi.advanceTimersByTime(60_000);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not wait when no tracker is expected (share links, 404, policy pages)', () => {
    vi.useFakeTimers();
    globalThis.window = {};
    track('Share Opened');
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('EVENTS whitelist', () => {
  it('is pinned: a new event or prop key needs a deliberate change here and in docs/analytics.md', () => {
    expect(EVENTS).toEqual({
      'Calculate Lifespan': [],
      'Result Shown': ['mode'],
      'Affiliate Impression': ['program', 'placement'],
      'Affiliate Click': ['program', 'placement'],
      'Share Opened': [],
      'Embed Calculate': [],
      Share: ['method'],
      Error: ['type'],
      'Outbound Link: Click': ['url'],
      'File Download': ['url'],
    });
  });

  it('never allows a prop key that looks like user input', () => {
    const userInput = /age|gender|sex|birth|location|country|lifestyle|factor/i;
    for (const keys of Object.values(EVENTS)) {
      for (const key of keys) expect(key).not.toMatch(userInput);
    }
  });
});
