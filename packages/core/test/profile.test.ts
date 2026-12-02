import { describe, expect, it } from 'vitest';
import {
  affectsScreenReaders,
  formatAnnouncement,
  isIssueInScope,
  resolveConfig,
} from '../src/index.js';
import { makeIssue } from './helpers.js';

describe('affectsScreenReaders', () => {
  it.each([
    [['1.1.1'], true],
    [['4.1.2'], true],
    [['3.1.1'], true],
    [['1.4.3'], false],
    [['2.5.8'], false],
    [['1.4.4'], false],
    [['1.4.3', '1.3.1'], true],
  ])('WCAG %j → %s', (wcag, expected) => {
    expect(affectsScreenReaders(makeIssue({ ruleId: 'r', wcag }))).toBe(expected);
  });

  it('classifies axe best practices by category', () => {
    const bp = (tags: string[]) => makeIssue({ ruleId: 'r', wcag: [], tags });
    expect(affectsScreenReaders(bp(['cat.semantics', 'best-practice']))).toBe(true);
    expect(affectsScreenReaders(bp(['cat.keyboard', 'best-practice']))).toBe(true);
    expect(affectsScreenReaders(bp(['cat.sensory-and-visual-cues', 'best-practice']))).toBe(false);
    expect(affectsScreenReaders(bp(['cat.color']))).toBe(false);
  });

  it('classifies best practices without categories by rule ID', () => {
    const bp = (ruleId: string) => makeIssue({ ruleId, wcag: [], tags: [] });
    expect(affectsScreenReaders(bp('aria_landmark_name_unique'))).toBe(true);
    expect(affectsScreenReaders(bp('text_contrast_sufficient'))).toBe(false);
    expect(affectsScreenReaders(bp('style_hover_persistent'))).toBe(false);
  });
});

describe('profile nvda', () => {
  const config = resolveConfig({ profile: 'nvda' });

  it('drops visual-only issues', () => {
    expect(isIssueInScope(makeIssue({ ruleId: 'r', wcag: ['1.4.3'] }), config)).toBe(false);
    expect(isIssueInScope(makeIssue({ ruleId: 'r', wcag: ['1.1.1'] }), config)).toBe(true);
  });

  it('reports non-visual best practices', () => {
    const region = makeIssue({ ruleId: 'region', wcag: [], tags: ['cat.keyboard'] });
    expect(isIssueInScope(region, config)).toBe(true);
  });

  it('keeps the WCAG target', () => {
    // 2.4.9 is AAA: in the screen reader set, but outside the default AA target.
    expect(isIssueInScope(makeIssue({ ruleId: 'r', wcag: ['2.4.9'] }), config)).toBe(false);
  });

  it('still reports rules that are explicitly included', () => {
    const included = resolveConfig({ profile: 'nvda', rules: { include: ['color-contrast'] } });
    const contrast = makeIssue({ ruleId: 'color-contrast', wcag: ['1.4.3'] });
    expect(isIssueInScope(contrast, included)).toBe(true);
  });
});

describe('formatAnnouncement', () => {
  const base = { reader: 'nvda' as const, role: 'img', name: '', speech: '' };
  it('says when an element is skipped because it has no name', () => {
    const skipped = { ...base, silent: true, missingName: true };
    expect(formatAnnouncement({ ...skipped, language: 'en' })).toBe(
      'NVDA: (not announced: no name)',
    );
    expect(formatAnnouncement({ ...skipped, language: 'es' })).toBe(
      'NVDA: (no se anuncia: sin nombre)',
    );
    expect(formatAnnouncement({ ...base, silent: true, missingName: false, language: 'en' })).toBe(
      'NVDA: (not announced)',
    );
  });
});
