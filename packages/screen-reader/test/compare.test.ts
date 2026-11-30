// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { compareSpeech, predictedParts } from '../nvda/compare.js';

describe('compareSpeech', () => {
  it('splits a prediction into parts', () => {
    expect(predictedParts('heading, level 2, Prices')).toEqual(['heading', 'level 2', 'Prices']);
  });

  it('ignores order, punctuation and case', () => {
    expect(compareSpeech('heading, level 2, Prices', ['Prices, heading, level 2'])).toEqual({
      match: true,
      missing: [],
      spoken: 'Prices, heading, level 2',
    });
    expect(
      compareSpeech('check box, not checked, I agree', ['I agree  check box  not checked']),
    ).toMatchObject({ match: true });
  });

  it('lists the parts NVDA did not say', () => {
    expect(compareSpeech('edit, required, Email, blank', ['Email', 'edit', 'required'])).toEqual({
      match: false,
      missing: ['blank'],
      spoken: 'Email edit required',
    });
  });

  it('matches labels that the capture splits', () => {
    expect(compareSpeech('menu button, submenu', ['menu button, sub Menu']).match).toBe(true);
  });

  it('matches whole words only', () => {
    expect(compareSpeech('link, Home', ['linked Homepage']).missing).toEqual(['link', 'Home']);
  });
});
