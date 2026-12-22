import type { NodeTarget, NvdaLanguage } from '@a11y-checker/core';
import type { NvdaReading, ReadingKind } from '@a11y-checker/sdk';

/** A line of what NVDA says when it reads the page, with where its element is. */
export interface ReadingLine extends Omit<NvdaReading, 'element'> {
  target: NodeTarget;
}

export interface PageReading {
  language: NvdaLanguage;
  lines: ReadingLine[];
  /** Lines in the page. More than `lines.length` when the page is too long. */
  total: number;
}

/** Lines sent to the panel. The rest of a longer page is left out, and the panel says so. */
export const MAX_LINES = 5000;

/**
 * Reads the page as NVDA would. Serialized and run in the page's top frame, after the
 * SDK's bundle: it must be self-contained. Errors are returned, not thrown, because
 * `executeScript` loses their message.
 */
export function readInPage(
  language: NvdaLanguage,
  maxLines: number,
): { reading: PageReading } | { error: string } {
  try {
    const { A11yChecker: api } = globalThis as unknown as {
      A11yChecker: {
        readNvda(root: Document, options: { language: NvdaLanguage }): NvdaReading[];
        getNodeTarget(node: Node): NodeTarget;
      };
    };
    const readings = api.readNvda(document, { language });
    const lines = readings
      .slice(0, maxLines)
      .map(({ element, ...line }) => ({ ...line, target: api.getNodeTarget(element) }));
    return { reading: { language, lines, total: readings.length } };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

/** What to show of a reading, as in NVDA's Elements List. */
export type ReadingFilter = 'all' | 'unnamed' | Exclude<ReadingKind, 'document' | 'text' | 'other'>;

export const READING_FILTERS: readonly { value: ReadingFilter; label: string }[] = [
  { value: 'all', label: 'Everything' },
  { value: 'heading', label: 'Headings' },
  { value: 'landmark', label: 'Landmarks' },
  { value: 'link', label: 'Links' },
  { value: 'button', label: 'Buttons' },
  { value: 'field', label: 'Form fields' },
  { value: 'graphic', label: 'Images' },
  { value: 'list', label: 'Lists' },
  { value: 'table', label: 'Tables' },
  { value: 'frame', label: 'Frames' },
  { value: 'unnamed', label: 'Without a name' },
];

export function filterLines(lines: readonly ReadingLine[], filter: ReadingFilter): ReadingLine[] {
  if (filter === 'all') return [...lines];
  if (filter === 'unnamed') return lines.filter((line) => line.missingName);
  return lines.filter((line) => line.kinds.includes(filter));
}
