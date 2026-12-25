// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import ParMode from './ParMode';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const render = (age, partnerAge) => {
  const el = document.createElement('div');
  document.body.appendChild(el);
  act(() => createRoot(el).render(<ParMode resultData={{ age, gender: 'male' }} />));
  const input = el.querySelector('#partnerAge');
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, partnerAge);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return el;
};
const rows = (el) => [...el.querySelectorAll('tbody tr')].map((tr) => tr.firstChild.textContent);
const note = (el) => el.querySelector('[data-testid="par-table-end-note"]')?.textContent ?? null;

describe('ParMode at the end of the life table (#91)', () => {
  it.each([
    ['99.50', '99'],
    ['110.50', '99'],
    ['40.50', '99'],
  ])('shows no figures, only the reason, when one is 99 or older (%s and %s)', (age, partnerAge) => {
    const el = render(age, partnerAge);
    expect(el.querySelector('table')).toBeNull();
    expect(el.textContent).not.toContain('Forventede år sammen');
    expect(el.textContent).not.toContain('%');
    expect(note(el)).toContain('slutter ved 100 år');
  });

  it('leaves out only the horizons past the table and says which', () => {
    const el = render('85.50', '85');
    expect(rows(el)).toEqual(['10 år']);
    expect(el.textContent).toContain('Forventede år sammen');
    expect(note(el)).toContain('om 20 og 30 år');
  });

  it('shows every horizon and no note for a younger couple', () => {
    const el = render('40.50', '38');
    expect(rows(el)).toEqual(['10 år', '20 år', '30 år']);
    expect(note(el)).toBeNull();
  });
});
