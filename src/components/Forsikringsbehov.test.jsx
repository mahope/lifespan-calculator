// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import Forsikringsbehov from './Forsikringsbehov';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const render = (fields) => {
  const el = document.createElement('div');
  document.body.appendChild(el);
  act(() => createRoot(el).render(<Forsikringsbehov resultData={{ age: '40' }} />));
  for (const [id, value] of Object.entries(fields)) {
    const input = el.querySelector(`#${id}`);
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  return el.textContent;
};

describe('Forsikringsbehov result text (#91)', () => {
  it('says the need is under 50.000 kr when it only rounds down to 0', () => {
    const text = render({ 'ins-income': '40000', 'ins-years': '1' });
    expect(text).toContain('Under 50.000 kr');
    expect(text).not.toContain('Dækningen ser rigelig ud');
  });

  it('says the cover is ample when existing cover meets the need', () => {
    const text = render({ 'ins-income': '500000', 'ins-existing': '6000000' });
    expect(text).toContain('Dækningen ser rigelig ud');
    expect(text).not.toContain('Under 50.000 kr');
  });

  it('shows the amount otherwise', () => {
    expect(render({ 'ins-income': '500000' })).toContain('~5.000.000 kr');
  });
});
