# Analytics (Umami, self-hosted)

Script: `https://stats.mahoje.dk/s.js`, website id `c76aaeb9-95ce-4470-bd54-aa284789069c` (public), loaded by the
inline script in `src/layouts/ThirdPartyHead.astro` with `data-domains="levetidsberegner.dk"` (the tracker is off on
any other hostname, e.g. a preview). The tracker counts `history.pushState` and `replaceState` navigations by itself.
No cookies. Events go to `https://stats.mahoje.dk/api/c`.

**Query strings never leave the page.** Umami stores the whole URL, so `data-before-send="umamiBeforeSend"` (defined
in the same inline script) reduces every page view and event URL to the path plus the campaign tags `utm_*` and `ref`.
A same-site referrer is sent as a path, any other referrer without its query. A page view whose URL did not change
(Umami also fires on `replaceState`) is dropped. Share links skip the tracker altogether (see below).

All custom events go through `track(eventName, props)` in `src/utils/analytics.js`, which calls `umami.track(name, props)`.
It never throws, drops unknown event names and any prop key not listed below, and
only passes string/number values. Umami has no queue before its script has loaded, so an event that arrives too early is
retried for up to 15 s (only when the head script has announced the tracker). **Never add user input** (age, sex,
birthdate, lifestyle answers, country) as a prop. Event names and prop keys are the ones the earlier statistics history was
imported under, so old and new data line up.

| Event (Umami event) | Props | Fired when |
| --- | --- | --- |
| `Calculate Lifespan` | none | The user submits the form |
| `Result Shown` | `mode` (`simple` / `advanced`) | A result is computed and shown (also for share-link auto-runs) |
| `Affiliate Impression` | `program` (`findforsikring`, `jura-docs`, `dokument24`), `placement` (`result-insurance`, `result-practical`) | Once per result, when the insurance card (or the expanded practical-papers links) is at least 50 % visible (`IntersectionObserver`) |
| `Affiliate Click` | `program`, `placement` | A partner link is clicked |
| `Share Opened` | none | The share dialog is opened |
| `Embed Calculate` | none | The form in the embeddable widget (`/embed`, inside an iframe on another site) is submitted. No props: neither input nor result leaves the iframe |
| `Share` | `method` (`clipboard-link`, `clipboard-results`, `native`, `twitter`, `facebook`, `linkedin`, `whatsapp`, `download-image`) | A share action is completed |
| `Error` | `type` (error class name) | The error boundary catches a render error |
| `Outbound Link: Click` | `url` (the link's address) | A link to another host is clicked (capture-phase listener in the inline head script, `click` and middle-click) |
| `File Download` | `url` | A link to a file (pdf, xlsx, docx, csv, zip, ...) is clicked, on this site or another |

The last two come from the inline script in `ThirdPartyHead.astro`, not from `track()`; they are in `EVENTS` so the
end-to-end privacy checks know them. A page view is Umami's own event without a name and carries no props.

The tracker also loads inside the widget iframe, so every load of `/embed` on a host
page counts as a page view (with the host page as referrer), whether or not anyone presses
Beregn. The page view carries no props and no user input. The info page's privacy text says so.

Share links (`?g=...`) skip both AdSense and the tracker for that page view (the scrubber returns before any third-party
script), and `/404` and the policy pages load no tracker.

## Goals to create in the Umami UI

- [ ] `Calculate Lifespan`
- [ ] `Result Shown` (property `mode`)
- [ ] `Affiliate Impression` (properties `program`, `placement`)
- [ ] `Affiliate Click` (properties `program`, `placement`)
- [ ] `Share Opened`
- [ ] `Embed Calculate`
- [ ] `Share` (property `method`; optional, already sent before this change)
- [ ] `Error` (property `type`; optional, already sent before this change)
- [ ] `Outbound Link: Click` and `File Download` (property `url`; optional)

Funnel suggestion: page view `/` -> `Result Shown` -> `Affiliate Impression` -> `Affiliate Click`.

## Testing note

The end-to-end suite opens the site as `http://levetidsberegner.dk:<port>` (Chrome maps the name to 127.0.0.1),
because `data-domains` switches the tracker off on any other hostname. It replays a pinned copy of `s.js` and records
`POST /api/c` locally; see `docs/testing.md`. To check events by hand against `npm run preview`, do the same: use the
production hostname locally, fulfil `stats.mahoje.dk` requests yourself and abort `partner-ads.com`.
