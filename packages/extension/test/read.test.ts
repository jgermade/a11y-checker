import { describe, expect, it } from 'vitest';
import { filterLines, type ReadingLine } from '../src/lib/read.js';

const line = (speech: string, options: Partial<ReadingLine>): ReadingLine => ({
  speech,
  kinds: ['text'],
  lang: 'en',
  missingName: false,
  unread: false,
  target: [['p']],
  ...options,
});

const LINES = [
  line('heading, level 1, link, Shop', { kinds: ['heading', 'link'] }),
  line('Welcome', {}),
  line('link, Tea', { kinds: ['link'] }),
  line('button', { kinds: ['button'], missingName: true }),
  line('', { kinds: ['graphic'], missingName: true }),
];

const speech = (lines: ReadingLine[]) => lines.map((l) => l.speech);

describe('filterLines', () => {
  it('shows everything, one kind, or what has no name', () => {
    expect(filterLines(LINES, 'all')).toEqual(LINES);
    expect(speech(filterLines(LINES, 'heading'))).toEqual(['heading, level 1, link, Shop']);
    expect(speech(filterLines(LINES, 'link'))).toEqual([
      'heading, level 1, link, Shop',
      'link, Tea',
    ]);
    expect(speech(filterLines(LINES, 'unnamed'))).toEqual(['button', '']);
    expect(filterLines(LINES, 'table')).toEqual([]);
  });
});
