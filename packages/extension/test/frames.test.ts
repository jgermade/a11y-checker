import type { CheckResult, Issue } from '@a11y-checker/core';
import { describe, expect, it } from 'vitest';
import { filterResultByFrames, framePathOf } from '../src/lib/frames.js';

const issue = (
  ruleId: string,
  targets: string[][][],
  impact: Issue['impact'] = 'serious',
): Issue => ({
  id: `axe/${ruleId}/violation`,
  ruleId,
  engine: 'axe',
  outcome: 'violation',
  impact,
  description: '',
  help: '',
  wcag: ['4.1.2'],
  actRuleIds: [],
  tags: [],
  nodes: targets.map((target, i) => ({
    target,
    html: `<b>${i}</b>`,
    impact: i === 0 ? impact : 'minor',
  })),
});

function makeResult(issues: Issue[]): CheckResult {
  return {
    url: 'https://example.test/',
    timestamp: '',
    duration: 0,
    engines: [],
    config: {} as CheckResult['config'],
    issues,
    summary: {
      outcomes: { violation: issues.length, incomplete: 0, pass: 0, inapplicable: 0 },
      violationsByImpact: { critical: 0, serious: issues.length, moderate: 0, minor: 0 },
    },
    errors: [],
  };
}

describe('framePathOf', () => {
  it('is the frame part of a target', () => {
    expect(framePathOf([['button']])).toBe('[]');
    expect(framePathOf([['iframe#a'], ['#host', 'button']])).toBe('[["iframe#a"]]');
  });
});

describe('filterResultByFrames', () => {
  const top = [['#top']];
  const inA = [['iframe#a'], ['#in-a']];
  const inB = [['iframe#b'], ['#in-b']];
  const keyOfPath = new Map<string, string | null>([
    [framePathOf(top), ''],
    [framePathOf(inA), '0'],
    [framePathOf(inB), '1'],
  ]);

  it('keeps only the nodes of the selected frames', () => {
    const result = makeResult([issue('button-name', [top, inA, inB])]);
    const filtered = filterResultByFrames(result, ['0'], keyOfPath);
    expect(filtered.issues).toHaveLength(1);
    expect(filtered.issues[0]?.nodes.map((n) => n.target)).toEqual([inA]);
  });

  it('drops issues without nodes left and recomputes the impact and summary', () => {
    const result = makeResult([
      issue('button-name', [top, inA], 'critical'),
      issue('link-name', [inB], 'serious'),
    ]);
    const filtered = filterResultByFrames(result, ['0'], keyOfPath);
    expect(filtered.issues.map((i) => i.ruleId)).toEqual(['button-name']);
    // The critical node was in the top document; the one left is minor.
    expect(filtered.issues[0]?.impact).toBe('minor');
    expect(filtered.summary.outcomes.violation).toBe(1);
    expect(filtered.summary.violationsByImpact).toEqual({
      critical: 0,
      serious: 0,
      moderate: 0,
      minor: 1,
    });
  });

  it('drops nodes whose frame could not be resolved', () => {
    const unknown = [['iframe#gone'], ['p']];
    const result = makeResult([issue('button-name', [unknown, top])]);
    const keys = new Map(keyOfPath).set(framePathOf(unknown), null);
    expect(filterResultByFrames(result, ['', '0'], keys).issues[0]?.nodes).toHaveLength(1);
  });

  it('keeps issues that have no nodes (inapplicable rules)', () => {
    const empty = { ...issue('x', []), outcome: 'inapplicable' as const };
    const filtered = filterResultByFrames(makeResult([empty]), [''], keyOfPath);
    expect(filtered.issues).toHaveLength(1);
  });
});
