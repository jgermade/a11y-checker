// A model of NVDA reading a page from top to bottom in browse mode ("say all"), line by
// line, as NVDA's Speech Viewer shows it. What is announced on entering and leaving each
// kind of element follows NVDA's own logic at its default settings:
// `getPresentationCategory` (source/textInfos/__init__.py) and `getControlFieldSpeech`
// (source/speech/speech.py) in nvaccess/nvda.
import type { NvdaLanguage, ScreenReaderAnnouncement } from '@a11y-checker/core';
import { a11y } from '@a11y-checker/engine-native';
import { LABELS, type Labels } from './labels.js';
import { announceNvda, LANDMARKS, normalize, NOT_ANNOUNCED, roleAndStates } from './nvda.js';

/** What a line is, for lists like NVDA's Elements List and its quick navigation keys. */
export type ReadingKind =
  | 'document'
  | 'text'
  | 'heading'
  | 'landmark'
  | 'link'
  | 'button'
  | 'field'
  | 'graphic'
  | 'list'
  | 'table'
  | 'frame'
  | 'other';

/** One line of the reading. */
export interface NvdaReading {
  /** The element the line is about; for text, the block that contains it. */
  element: Element;
  /** More than one when they are read together, as in a heading that is a link. */
  kinds: ReadingKind[];
  /** What NVDA says. Empty when NVDA says nothing for something that needs a name. */
  speech: string;
  /** The language of the content (its closest `lang`), or `''`. */
  lang: string;
  /** The element needs an accessible name and has none. */
  missingName: boolean;
  /** A frame whose content could not be read, because it has another origin. */
  unread: boolean;
}

export interface ReadOptions {
  /** NVDA's language: `'en'` (default) or `'es'`. */
  language?: NvdaLanguage;
}

/** Roles read as a single thing: their content is their name. */
const ATOMIC: Readonly<Record<string, ReadingKind>> = {
  button: 'button',
  checkbox: 'field',
  combobox: 'field',
  image: 'graphic',
  img: 'graphic',
  listbox: 'field',
  math: 'other',
  menuitem: 'other',
  menuitemcheckbox: 'other',
  menuitemradio: 'other',
  meter: 'other',
  option: 'other',
  progressbar: 'other',
  radio: 'field',
  scrollbar: 'other',
  searchbox: 'field',
  separator: 'other',
  slider: 'field',
  spinbutton: 'field',
  switch: 'field',
  tab: 'other',
  textbox: 'field',
};

/** Roles announced on entering them, before their content. */
const CONTAINERS: Readonly<Record<string, ReadingKind>> = {
  alertdialog: 'other',
  application: 'other',
  blockquote: 'other',
  dialog: 'other',
  figure: 'other',
  grid: 'table',
  group: 'other',
  list: 'list',
  menu: 'other',
  menubar: 'other',
  radiogroup: 'other',
  table: 'table',
  toolbar: 'other',
  tree: 'other',
  treegrid: 'table',
  ...Object.fromEntries([...LANDMARKS].map((role) => [role, 'landmark' as const])),
};

/** Containers that NVDA ignores when they have no name. */
const NEEDS_NAME = new Set(['form', 'group', 'radiogroup', 'region']);

/** Containers with no "out of ...": NVDA says it for the others. */
const SILENT_EXIT = new Set([
  ...[...LANDMARKS].filter((role) => role !== 'region'),
  'alertdialog',
  'application',
  'dialog',
  'tree',
]);

/** Elements that name their parent, so NVDA's line for the parent already has their text. */
const NAMES_PARENT = new Set(['caption', 'figcaption', 'legend']);

interface CellPosition {
  row: number;
  column: number;
  rowHeader: string;
  columnHeader: string;
}

interface TableContext {
  cells: Map<Element, CellPosition>;
  /** The last row and column announced: NVDA only says what changes. */
  row: number;
  column: number;
}

const ARIA_CELLS =
  '[role="cell"],[role="gridcell"],[role="columnheader"],[role="rowheader"],td:not([role]),th:not([role])';

function tableRows(table: Element): { cell: Element; columns: number; rows: number }[][] {
  if (table.localName === 'table') {
    return Array.from((table as HTMLTableElement).rows).map((row) =>
      Array.from(row.cells).map((cell) => ({ cell, columns: cell.colSpan, rows: cell.rowSpan })),
    );
  }
  return Array.from(table.querySelectorAll('[role="row"]')).map((row) =>
    Array.from(row.querySelectorAll(ARIA_CELLS)).map((cell) => ({ cell, columns: 1, rows: 1 })),
  );
}

function headerFor(cell: Element, rowCells: readonly Element[]): 'row' | 'column' | null {
  const role = cell.getAttribute('role');
  if (role === 'columnheader') return 'column';
  if (role === 'rowheader') return 'row';
  if (cell.localName !== 'th') return null;
  const scope = cell.getAttribute('scope')?.toLowerCase();
  if (scope === 'row' || scope === 'rowgroup') return 'row';
  if (scope === 'col' || scope === 'colgroup') return 'column';
  return rowCells.every((other) => other.localName === 'th') ? 'column' : 'row';
}

/** The row, column and headers of every cell, taking spans into account. */
function cellPositions(table: Element): Map<Element, CellPosition> {
  const rows = tableRows(table);
  const grid: Element[][] = rows.map(() => []);
  const headers = new Map<Element, 'row' | 'column' | null>();
  const starts: { cell: Element; row: number; column: number }[] = [];
  for (const [r, cells] of rows.entries()) {
    const rowCells = cells.map(({ cell }) => cell);
    let column = 0;
    for (const { cell, columns, rows: rowSpan } of cells) {
      while (grid[r]?.[column]) column++;
      headers.set(cell, headerFor(cell, rowCells));
      starts.push({ cell, row: r, column });
      const lastRow = Math.min(rows.length, r + Math.max(1, rowSpan));
      for (let i = r; i < lastRow; i++) {
        for (let j = column; j < column + columns; j++) {
          const line = grid[i];
          if (line) line[j] = cell;
        }
      }
      column += columns;
    }
  }

  const text = (cell: Element) => normalize(cell.textContent);
  const positions = new Map<Element, CellPosition>();
  for (const { cell, row, column } of starts) {
    let rowHeader = '';
    let columnHeader = '';
    for (let i = row - 1; i >= 0 && !columnHeader; i--) {
      const above = grid[i]?.[column];
      if (above && headers.get(above) === 'column') columnHeader = text(above);
    }
    for (let j = column - 1; j >= 0 && !rowHeader; j--) {
      const before = grid[row]?.[j];
      if (before && headers.get(before) === 'row') rowHeader = text(before);
    }
    positions.set(cell, { row: row + 1, column: column + 1, rowHeader, columnHeader });
  }
  return positions;
}

/** The number of an item in its list, counting `start`, `value` and `reversed`. */
function itemNumber(item: Element): number {
  const list = item.parentElement;
  const items = Array.from(list?.children ?? []).filter((child) => child.localName === 'li');
  const reversed = list?.hasAttribute('reversed') ?? false;
  let number = Number(list?.getAttribute('start') ?? (reversed ? items.length : 1));
  for (const child of items) {
    if (child.hasAttribute('value')) number = (child as HTMLLIElement).value;
    if (child === item) break;
    number += reversed ? -1 : 1;
  }
  return number;
}

/** What NVDA says for the marker of a list item, or `''`. */
function listMarker(item: Element, style: CSSStyleDeclaration, lang: string, labels: Labels) {
  if (item.localName !== 'li' || style.display !== 'list-item') return '';
  const type = style.listStyleType;
  if (type === 'decimal') return `${itemNumber(item)}.`;
  // NVDA names symbols in the language of the content, not in its own.
  const primary = lang.toLowerCase().split('-')[0];
  const names = primary === 'en' || primary === 'es' ? LABELS[primary] : labels;
  return names.bullets[type] ?? '';
}

/** Children in the flat tree: shadow content, and what is assigned to each slot. */
function flatChildren(element: Element): Node[] {
  if (element.localName === 'slot') {
    const assigned = (element as HTMLSlotElement).assignedNodes();
    if (assigned.length > 0) return assigned;
  }
  return Array.from((element.shadowRoot ?? element).childNodes);
}

const isDetailsSummary = (element: Element) =>
  element.localName === 'summary' && element.parentElement?.localName === 'details';

/** Whether an `aria-label` or `aria-labelledby` replaces what would name the element. */
const hasAriaName = (element: Element) =>
  element.hasAttribute('aria-label') || element.hasAttribute('aria-labelledby');

/** Whether the text of a label, legend or caption is already in another element's line. */
function isReadWithAnother(element: Element): boolean {
  const named =
    element.localName === 'label'
      ? (element as HTMLLabelElement).control
      : NAMES_PARENT.has(element.localName)
        ? element.parentElement
        : null;
  if (!named || hasAriaName(named) || a11y.isProgrammaticallyHidden(named)) return false;
  const role = a11y.semanticRole(named) ?? '';
  return (role in ATOMIC || role in CONTAINERS) && a11y.accessibleName(named) !== '';
}

/** Where the walk is: what an element inherits from the ones that contain it. */
interface Position {
  /** The closest block, which text lines point to. */
  block: Element;
  lang: string;
  /** The text here is already in another line. */
  muted: boolean;
}

class Reader {
  readonly readings: NvdaReading[] = [];
  private readonly labels: Labels;
  /** Text not yet read: a line of it ends at the next block or control. */
  private text = '';
  private textPosition: Position | null = null;
  /** The row and column to say before the next line. */
  private coordinates: string[] = [];
  /** The marker of a list item, to say at the start of its first line. */
  private marker = '';
  /** "Out of ..." lines, said when there is something after them. */
  private exits: NvdaReading[] = [];
  private table: TableContext | null = null;

  constructor(private readonly language: NvdaLanguage) {
    this.labels = LABELS[language];
  }

  document(doc: Document): void {
    const root = doc.documentElement;
    const lang = root.getAttribute('lang')?.trim() ?? '';
    const title = normalize(doc.title);
    this.add({
      element: root,
      kinds: ['document'],
      speech: [title, this.labels.roles.document].filter(Boolean).join(', '),
      lang,
      missingName: title === '',
    });
    this.body(doc, lang);
  }

  children(element: Element, position: Position): void {
    for (const child of flatChildren(element)) {
      if (child.nodeType === 3) this.addText((child as Text).data, position);
      else if (child.nodeType === 1) this.visit(child as Element, position);
    }
  }

  visit(element: Element, from: Position): void {
    const name = element.localName;
    if (NOT_ANNOUNCED.has(name) && name !== 'body') return;
    if (name === 'br') {
      this.endText();
      return;
    }
    const style = element.ownerDocument.defaultView?.getComputedStyle(element);
    if (!style || this.isLeftOut(element, style)) return;
    const position: Position = {
      block: from.block,
      lang: element.getAttribute('lang')?.trim() ?? from.lang,
      muted: from.muted || isReadWithAnother(element),
    };
    const isBlock = !style.display.startsWith('inline') && style.display !== 'contents';
    if (isBlock) {
      this.endText();
      position.block = element;
    }
    const marker = listMarker(element, style, position.lang, this.labels);
    if (marker) this.marker = marker;
    // (The children of something that is `visibility: hidden` can be visible.)
    if (style.visibility === 'visible') this.enter(element, position);
    else this.visibleChildren(element, position);
    if (isBlock) this.endText();
  }

  endText(): void {
    const speech = normalize(this.text);
    const position = this.textPosition;
    this.text = '';
    this.textPosition = null;
    if (speech && position) {
      this.add({ element: position.block, kinds: ['text'], speech, lang: position.lang });
    }
  }

  private isLeftOut(element: Element, style: CSSStyleDeclaration): boolean {
    // <area> elements have no box: they are exposed through the image that uses them.
    if (element.localName === 'area') return a11y.isProgrammaticallyHidden(element);
    return (
      style.display === 'none' ||
      element.getAttribute('aria-hidden') === 'true' ||
      element.hasAttribute('inert') ||
      element.getAttribute('hidden') === 'until-found'
    );
  }

  private visibleChildren(element: Element, position: Position): void {
    for (const child of flatChildren(element)) {
      if (child.nodeType === 1) this.visit(child as Element, position);
    }
  }

  private enter(element: Element, position: Position): void {
    const cell = this.table?.cells.get(element);
    if (cell) this.cell(element, cell, position);
    else this.content(element, position);
  }

  /** Reads a table cell: its row and column when they change, then its content. */
  private cell(element: Element, cell: CellPosition, position: Position): void {
    this.endText();
    const table = this.table;
    if (table && table.row !== cell.row) {
      this.coordinates.push(cell.rowHeader, this.labels.row(cell.row));
      table.row = cell.row;
    }
    if (table && table.column !== cell.column) {
      this.coordinates.push(cell.columnHeader, this.labels.column(cell.column));
      table.column = cell.column;
    }
    this.children(element, position);
    this.endText();
    // An empty cell: NVDA says only where it is.
    if (this.coordinates.length > 0) {
      this.add({ element, kinds: ['text'], speech: '', lang: position.lang });
    }
  }

  private content(element: Element, position: Position): void {
    const { localName } = element;
    if (localName === 'iframe' || localName === 'frame') {
      this.frame(element, position);
      return;
    }
    // Players have controls of their own, which are not in the document.
    if (localName === 'audio' || localName === 'video') return;
    if (isDetailsSummary(element)) {
      this.summary(element, position);
      return;
    }

    // (The role mapping has no <blockquote>.)
    const role = a11y.semanticRole(element) ?? (localName === 'blockquote' ? 'blockquote' : '');
    const atomic = ATOMIC[role];
    const container = CONTAINERS[role];
    if (atomic) this.atomic(element, atomic, position);
    else if (role === 'heading') this.composed(element, 'heading', position);
    else if (role === 'link') this.composed(element, 'link', position);
    else if (role === 'treeitem') this.treeItem(element, position);
    else if (container && !(NEEDS_NAME.has(role) && !a11y.accessibleName(element))) {
      this.container(element, role, container, position);
    } else if (localName === 'details' && !(element as HTMLDetailsElement).open) {
      for (const child of element.children) {
        if (isDetailsSummary(child)) {
          this.visit(child, position);
          break;
        }
      }
    } else this.children(element, position);
  }

  private announce(element: Element): ScreenReaderAnnouncement | null {
    return announceNvda(element, { language: this.language, maxLength: Infinity });
  }

  private atomic(element: Element, kind: ReadingKind, position: Position): void {
    // The image of a label is part of the name of its field.
    if (kind === 'graphic' && position.muted) return;
    const announcement = this.announce(element);
    if (!announcement || (announcement.silent && !announcement.missingName)) return;
    this.endText();
    let { speech } = announcement;
    if (element.localName === 'math' && !announcement.name) {
      speech = [speech, normalize(element.textContent)].filter(Boolean).join(', ');
    }
    const { missingName } = announcement;
    this.add({ element, kinds: [kind], speech, lang: position.lang, missingName });
  }

  /** Reads a heading or a link, with what it contains when it is more than text. */
  private composed(element: Element, kind: 'heading' | 'link', position: Position): void {
    this.endText();
    const announcement = this.announce(element);
    if (!announcement) return;
    let { speech } = announcement;
    const kinds: ReadingKind[] = [kind];
    if (!hasAriaName(element)) {
      const reader = new Reader(this.language);
      reader.children(element, { ...position, block: element, muted: false });
      reader.endText();
      const inner = reader.readings.filter((reading) => reading.speech !== '');
      const others = new Set(inner.flatMap((r) => r.kinds).filter((k) => k !== 'text'));
      if (others.size > 0) {
        kinds.push(...others);
        speech = [
          ...roleAndStates(element, kind, this.labels),
          ...inner.map((reading) => reading.speech),
        ].join(', ');
      }
    }
    const { missingName } = announcement;
    this.add({ element, kinds, speech, lang: position.lang, missingName });
  }

  /** Reads the `<summary>` of a `<details>`, which Chrome exposes as a button. */
  private summary(element: Element, position: Position): void {
    this.endText();
    const text = normalize(element.textContent);
    this.add({
      element,
      kinds: ['button'],
      speech: [...roleAndStates(element, 'button', this.labels), text].filter(Boolean).join(', '),
      lang: position.lang,
      missingName: text === '',
    });
  }

  private treeItem(element: Element, position: Position): void {
    if (!element.querySelector('[role="group"]')) {
      this.atomic(element, 'other', position);
      return;
    }
    this.endText();
    const speech = roleAndStates(element, 'treeitem', this.labels).join(', ');
    this.add({ element, kinds: ['other'], speech, lang: position.lang });
    this.children(element, position);
  }

  private container(element: Element, role: string, kind: ReadingKind, position: Position): void {
    this.endText();
    const announcement = this.announce(element);
    if (announcement) {
      const { missingName } = announcement;
      const speech = role === 'blockquote' ? this.containerLabel(role) : announcement.speech;
      this.add({ element, kinds: [kind], speech, lang: position.lang, missingName });
    }
    const outer = this.table;
    if (kind === 'table') this.table = { cells: cellPositions(element), row: 0, column: 0 };
    this.children(element, position);
    this.endText();
    this.table = outer;
    if (!SILENT_EXIT.has(role)) this.leave(element, this.containerLabel(role), position);
  }

  private frame(element: Element, position: Position): void {
    this.endText();
    const doc = a11y.frameDocument(element);
    const title = normalize(
      element.getAttribute('aria-label') ?? element.getAttribute('title') ?? '',
    );
    const label = this.labels.roles.frame ?? '';
    this.add({
      element,
      kinds: ['frame'],
      speech: [title, label].filter(Boolean).join(', '),
      lang: position.lang,
      missingName: title === '',
      unread: doc === null,
    });
    if (!doc) return;
    this.body(doc, doc.documentElement.getAttribute('lang')?.trim() ?? '');
    this.leave(element, label, position);
  }

  private body(doc: Document, lang: string): void {
    // (A frameset, or a document that is still empty, has no <body>.)
    const body = doc.body as HTMLElement | null;
    if (!body) return;
    this.visit(body, { block: body, lang, muted: false });
    this.endText();
  }

  private containerLabel(role: string): string {
    if (role === 'list') return this.labels.roles.listbox ?? '';
    if (role === 'table') return this.labels.roles.grid ?? '';
    return this.labels.roles[role] ?? '';
  }

  private leave(element: Element, label: string, position: Position): void {
    this.exits.push({
      element,
      kinds: ['other'],
      speech: this.labels.outOf(label),
      lang: position.lang,
      missingName: false,
      unread: false,
    });
  }

  private addText(data: string, position: Position): void {
    if (position.muted) return;
    if (this.textPosition && this.textPosition.lang !== position.lang && data.trim()) {
      this.endText();
    }
    if (data.trim()) this.textPosition ??= position;
    this.text += data;
  }

  private add(
    reading: Omit<NvdaReading, 'missingName' | 'unread'> &
      Partial<Pick<NvdaReading, 'missingName' | 'unread'>>,
  ): void {
    let { speech } = reading;
    if (speech || !reading.missingName) {
      speech = [...this.coordinates, [this.marker, speech].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', ');
      this.coordinates = [];
      this.marker = '';
    }
    this.readings.push(...this.exits.splice(0), {
      missingName: false,
      unread: false,
      ...reading,
      speech,
    });
  }
}

/**
 * What NVDA says when it reads a page from top to bottom in browse mode (with Chrome), one
 * line at a time: the page's title, then each block of text, heading, link, control and
 * image, with the lists, tables, landmarks and groups it enters and leaves. Open shadow
 * roots and same-origin frames are read too.
 *
 * @example
 * readNvda(document).map((line) => line.speech)
 * // ['Shop, document', 'main landmark', 'heading, level 1, Prices', 'list with 2 items', …]
 */
export function readNvda(root: Document | Element, options: ReadOptions = {}): NvdaReading[] {
  const reader = new Reader(options.language ?? 'en');
  if (root.nodeType === 9) reader.document(root as Document);
  else {
    const element = root as Element;
    reader.visit(element, {
      block: element,
      lang: element.closest('[lang]')?.getAttribute('lang')?.trim() ?? '',
      muted: false,
    });
    reader.endText();
  }
  return reader.readings;
}
