// Privacy: the calculation runs entirely in the browser. Events carry no user
// input (age, sex, birthdate, lifestyle answers, location). Every call goes
// through track(), which only lets whitelisted event names and prop keys out.
// Keep docs/analytics.md in sync with this table.
// The last two are sent by the inline script in layouts/ThirdPartyHead.astro (clicks on external links and
// on files), not by track(); they are listed so the end-to-end privacy checks know them.
export const EVENTS = {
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
};

// Umami has no queue before its script has loaded, so an event that arrives too early is retried for up to 15 s.
// It only waits when the head script has said the tracker is coming (not on share links, 404 and the policy pages).
const RETRY_MS = 500;
const MAX_TRIES = 30;

function send(name, data, tries) {
  try {
    if (typeof window === 'undefined') return;
    const umami = window.umami;
    if (umami && typeof umami.track === 'function') {
      if (data) umami.track(name, data);
      else umami.track(name);
      return;
    }
    if (window.__umamiExpected && tries < MAX_TRIES) setTimeout(() => send(name, data, tries + 1), RETRY_MS);
  } catch {
    // Analytics must never break the app.
  }
}

export function track(eventName, props) {
  try {
    if (!Object.prototype.hasOwnProperty.call(EVENTS, eventName)) return;
    const allowed = EVENTS[eventName];
    const clean = {};
    for (const key of Object.keys(props || {})) {
      const value = props[key];
      if (allowed.includes(key) && (typeof value === 'string' || typeof value === 'number')) {
        clean[key] = value;
      }
    }
    send(eventName, Object.keys(clean).length > 0 ? clean : undefined, 0);
  } catch {
    // Analytics must never break the app.
  }
}

// Any arguments are ignored on purpose.
export function trackCalculate() {
  track('Calculate Lifespan');
}
