const ROUND_TO = 100000; // kr

// The unrounded need in kr (zero or negative when covered), or null for unusable input.
function rawNeed(annualIncome, years, { sharePct = 100, existingCover = 0 } = {}) {
  if (!Number.isFinite(annualIncome) || !Number.isFinite(years)) return null;
  if (annualIncome <= 0 || years <= 0) return null;
  const share = Number.isFinite(sharePct) ? Math.min(100, Math.max(0, sharePct)) : 100;
  const existing = Number.isFinite(existingCover) ? Math.max(0, existingCover) : 0;
  const raw = (annualIncome * share) / 100 * years - existing;
  return Number.isFinite(raw) ? raw : null;
}

// A transparent, indicative life-insurance cover estimate: the deceased's share of
// the income, replaced over the years dependents still need support, minus existing
// cover (employer/pension death cover), rounded to a round figure. No discounting
// (the sum is not reduced to a present value). Not advice, just a starting point.
// `sharePct` is 0-100 (default 100 = all of the income entered); `existingCover` in kr.
export function estimateCover(annualIncome, years, options) {
  const raw = rawNeed(annualIncome, years, options);
  return raw > 0 ? Math.round(raw / ROUND_TO) * ROUND_TO : 0;
}

/**
 * What the estimate means: 'need' (a rounded amount to show), 'small' (a need below
 * 50,000 kr, which rounds to 0), 'covered' (existing cover meets the whole need) or
 * null when the input gives no estimate. Same arguments as `estimateCover`.
 */
export function coverStatus(annualIncome, years, options) {
  const raw = rawNeed(annualIncome, years, options);
  if (raw === null) return null;
  if (raw <= 0 && options?.existingCover > 0) return 'covered';
  return raw < ROUND_TO / 2 ? 'small' : 'need';
}
