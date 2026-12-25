// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Pension from './Pension';
import { computeResult, formatYears } from '../utils/lifespanMath';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const NOW = new Date('2026-11-05T12:00:00');
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

const render = (age, lifestyleFactors = {}) => {
  const result = computeResult({ ageOrBirthdate: age, gender: 'female', lifestyleFactors }, NOW);
  const el = document.createElement('div');
  act(() => createRoot(el).render(<Pension resultData={result} />));
  const figures = Object.fromEntries(
    [...el.querySelectorAll('dl > div')].map((d) => [d.querySelector('dt').textContent, d.querySelector('dd').textContent])
  );
  return { result, figures };
};

describe('Pension: expected years (#91)', () => {
  it.each([[80, {}], [80, { exercise: 6 }], [99, {}]])(
    'shows the years left today, as in the headline, for a retired %i-year-old (%o)',
    (age, factors) => {
      const { result, figures } = render(age, factors);
      expect(figures['Forventede år tilbage i dag']).toBe(formatYears(Number(result.remainingYears)));
      expect(figures).not.toHaveProperty('Forventede pensionsår');
    }
  );

  it('keeps the full expected retirement before the pension age', () => {
    const { result, figures } = render(40);
    expect(figures['Forventede pensionsår']).toBe(String(Math.round(result.adjustedLifeExpectancy - 70)));
    expect(figures).not.toHaveProperty('Forventede år tilbage i dag');
  });
});
