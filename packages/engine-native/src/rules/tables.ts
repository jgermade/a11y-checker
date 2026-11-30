// Table rules: headers attributes refer to cells of the same table (a25f45).
import {
  composedElements,
  isHtmlElement,
  isIncludedInAccessibilityTree,
  isVisible,
  semanticRole,
} from '../a11y.js';
import { actUrl, defineRule, failed, passed, type NativeRule } from '../rule.js';

const TABLE_ROLES = new Set(['table', 'grid', 'treegrid']);

const isCell = (element: Element) =>
  isHtmlElement(element) && (element.localName === 'td' || element.localName === 'th');

/** The table a cell belongs to: its nearest table ancestor in the same tree. */
const ownerTable = (cell: Element) => cell.parentElement?.closest('table') ?? null;

const tokens = (value: string) =>
  value
    .trim()
    .split(/[\t\n\f\r ]+/)
    .filter(Boolean);

export const tdHeadersAttr: NativeRule = defineRule({
  id: 'td-headers-attr',
  actRuleIds: ['a25f45'],
  wcag: ['1.3.1'],
  impact: 'serious',
  description: 'headers attributes of table cells refer to other cells of the same table.',
  help: 'Make every ID in the headers attribute point to a header cell of the same table, and not to the cell itself',
  helpUrl: actUrl('a25f45'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (!isCell(element) || !element.hasAttribute('headers')) continue;
      const table = ownerTable(element);
      if (!table || !isHtmlElement(table)) continue;
      if (!isVisible(table) || !isIncludedInAccessibilityTree(table)) continue;
      if (TABLE_ROLES.has(semanticRole(table) ?? '')) yield element;
    }
  },
  expectation(target) {
    const table = ownerTable(target);
    const ids = tokens(target.getAttribute('headers') ?? '');
    const own = target.getAttribute('id');
    if (own && ids.includes(own)) {
      return failed(`The headers attribute refers to the cell itself ("${own}").`);
    }
    const root = target.getRootNode() as Document | ShadowRoot;
    const outside = ids.filter((id) => {
      const referenced = root.getElementById(id);
      return !referenced || !isCell(referenced) || ownerTable(referenced) !== table;
    });
    if (ids.length === 0) return failed('The headers attribute is empty.');
    return outside.length === 0
      ? passed('Every ID in the headers attribute refers to a cell of the same table.')
      : failed(
          `The headers attribute refers to ${outside.map((id) => `"${id}"`).join(', ')}, which ${outside.length === 1 ? 'is' : 'are'} not a cell of the same table.`,
        );
  },
});

const HEADER_ROLES = new Set(['columnheader', 'rowheader']);
const CELL_ROLES = new Set(['cell', 'gridcell', 'columnheader', 'rowheader']);

/** A cell in the table grid: its position, size and how it acts as a header. */
interface GridCell {
  element: Element;
  x: number;
  y: number;
  width: number;
  height: number;
  /** As a header: applies to cells below (column), to the right (row), or both (auto). */
  scope: 'column' | 'row' | 'auto' | null;
  /** IDs of its headers attribute, or `null` when it has none. */
  headers: string[] | null;
}

const span = (value: string | null, fallback = 1) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

function headerScope(element: Element): GridCell['scope'] {
  const role = semanticRole(element);
  if (!HEADER_ROLES.has(role ?? '')) return null;
  if (element.localName === 'th' && isHtmlElement(element)) {
    const scope = (element.getAttribute('scope') ?? '').trim().toLowerCase();
    if (scope === 'col' || scope === 'colgroup') return 'column';
    if (scope === 'row' || scope === 'rowgroup') return 'row';
    // An explicit role decides; the implicit role of th is always columnheader.
    if (element.hasAttribute('role')) return role === 'rowheader' ? 'row' : 'column';
    return 'auto';
  }
  return role === 'rowheader' ? 'row' : 'column';
}

/** Rows and cells of an HTML table, with row and column spans (HTML table model, simplified). */
function htmlGrid(table: HTMLTableElement): GridCell[] {
  const cells: GridCell[] = [];
  const taken: boolean[][] = [];
  Array.from(table.rows).forEach((row, y) => {
    let x = 0;
    for (const cell of Array.from(row.cells)) {
      while (taken[y]?.[x]) x++;
      const width = span(cell.getAttribute('colspan'));
      const height = span(cell.getAttribute('rowspan'));
      for (let dy = 0; dy < height; dy++) {
        const line = (taken[y + dy] ??= []);
        for (let dx = 0; dx < width; dx++) line[x + dx] = true;
      }
      const headers = cell.getAttribute('headers');
      cells.push({
        element: cell,
        x,
        y,
        width,
        height,
        scope: headerScope(cell),
        headers: headers === null ? null : tokens(headers),
      });
      x += width;
    }
  });
  return cells;
}

/** The closest table, grid or treegrid ancestor of an element. */
function ariaTableOf(element: Element): Element | null {
  for (let current = element.parentElement; current; current = current.parentElement) {
    if (TABLE_ROLES.has(semanticRole(current) ?? '')) return current;
  }
  return null;
}

/** Rows and cells of an ARIA table, in DOM order (aria-colspan respected). */
function ariaGrid(table: Element): GridCell[] {
  const cells: GridCell[] = [];
  const rows = Array.from(table.querySelectorAll('*')).filter(
    (element) => semanticRole(element) === 'row' && ariaTableOf(element) === table,
  );
  rows.forEach((row, y) => {
    let x = 0;
    for (const cell of row.querySelectorAll('*')) {
      if (!CELL_ROLES.has(semanticRole(cell) ?? '')) continue;
      let owner = cell.parentElement;
      while (owner && owner !== row && semanticRole(owner) !== 'row') owner = owner.parentElement;
      if (owner !== row) continue;
      const width = span(cell.getAttribute('aria-colspan'));
      cells.push({
        element: cell,
        x,
        y,
        width,
        height: 1,
        scope: headerScope(cell),
        headers: null,
      });
      x += width;
    }
  });
  return cells;
}

const overlaps = (a: number, aSize: number, b: number, bSize: number) =>
  a < b + bSize && b < a + aSize;

/** Whether a header cell is assigned to `cell`, by its headers attribute or by position. */
function isAssigned(header: GridCell, cell: GridCell): boolean {
  if (cell === header) return false;
  if (cell.headers) {
    const id = header.element.getAttribute('id');
    return id !== null && cell.headers.includes(id);
  }
  const below =
    header.scope !== 'row' &&
    cell.y >= header.y + header.height &&
    overlaps(cell.x, cell.width, header.x, header.width);
  const right =
    header.scope !== 'column' &&
    cell.x >= header.x + header.width &&
    overlaps(cell.y, cell.height, header.y, header.height);
  return below || right;
}

function tableOfHeader(header: Element): Element | null {
  return header.localName === 'th' && isHtmlElement(header)
    ? ownerTable(header)
    : ariaTableOf(header);
}

export const thHasDataCells: NativeRule = defineRule({
  id: 'th-has-data-cells',
  actRuleIds: ['d0f69e'],
  wcag: ['1.3.1'],
  impact: 'serious',
  description: 'Table header cells are assigned to at least one cell.',
  help: 'Make every header cell apply to some cells: remove empty header columns or rows, or fix the headers and scope attributes',
  helpUrl: actUrl('d0f69e'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (!HEADER_ROLES.has(semanticRole(element) ?? '')) continue;
      if (!isIncludedInAccessibilityTree(element)) continue;
      const table = tableOfHeader(element);
      if (table && TABLE_ROLES.has(semanticRole(table) ?? '')) yield element;
    }
  },
  expectation(target) {
    const table = tableOfHeader(target);
    if (!table) return failed('The header cell is not inside a table.');
    const grid =
      table.localName === 'table' && isHtmlElement(table)
        ? htmlGrid(table as HTMLTableElement)
        : ariaGrid(table);
    const header = grid.find((cell) => cell.element === target);
    if (!header) return failed('The header cell is not part of the table grid.');
    return grid.some((cell) => isAssigned(header, cell))
      ? passed('The header cell applies to at least one cell.')
      : failed(
          'The header cell does not apply to any cell. Screen readers announce headers as cells move, so an unused header is confusing or hides a broken table structure.',
        );
  },
});
