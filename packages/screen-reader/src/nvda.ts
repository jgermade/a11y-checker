// A model of what NVDA says for an element in browse mode, with Chrome, in English, at
// default verbosity. It is computed from the accessibility tree (role, name, states
// and description), so it shows what NVDA *can* say: if the role or name is missing
// here, it is missing for NVDA too. Wording follows NVDA's English role and state
// labels; exact phrasing, punctuation and order can differ between NVDA versions.
import type { ScreenReaderAnnouncement } from '@a11y-checker/core';
import { a11y } from '@a11y-checker/engine-native';
import { computeAccessibleDescription } from 'dom-accessibility-api';

/** NVDA's English labels for ARIA roles. Roles not listed are not announced. */
const ROLE_LABELS: Record<string, string> = {
  alert: 'alert',
  alertdialog: 'alert dialog',
  application: 'application',
  article: 'article',
  banner: 'banner landmark',
  blockquote: 'block quote',
  button: 'button',
  cell: '',
  checkbox: 'check box',
  columnheader: 'column header',
  combobox: 'combo box',
  complementary: 'complementary landmark',
  contentinfo: 'content info landmark',
  definition: 'definition',
  dialog: 'dialog',
  document: 'document',
  feed: 'feed',
  figure: 'figure',
  form: 'form landmark',
  grid: 'table',
  gridcell: '',
  group: 'grouping',
  heading: 'heading',
  img: 'graphic',
  image: 'graphic',
  link: 'link',
  list: 'list',
  listbox: 'list',
  listitem: '',
  log: 'log',
  main: 'main landmark',
  marquee: 'marquee',
  math: 'math',
  menu: 'menu',
  menubar: 'menu bar',
  menuitem: 'menu item',
  menuitemcheckbox: 'check menu item',
  menuitemradio: 'radio menu item',
  meter: 'meter',
  navigation: 'navigation landmark',
  note: 'note',
  option: 'option',
  progressbar: 'progress bar',
  radio: 'radio button',
  radiogroup: 'grouping',
  region: 'region',
  row: 'row',
  rowheader: 'row header',
  search: 'search landmark',
  searchbox: 'edit',
  separator: 'separator',
  slider: 'slider',
  spinbutton: 'spin button',
  status: 'status bar',
  switch: 'toggle button',
  tab: 'tab',
  table: 'table',
  tablist: 'tab control',
  tabpanel: 'property page',
  term: 'term',
  textbox: 'edit',
  timer: 'timer',
  toolbar: 'tool bar',
  tooltip: 'tool tip',
  tree: 'tree view',
  treegrid: 'tree view',
  treeitem: 'tree view item',
};

const LANDMARKS = new Set([
  'banner',
  'complementary',
  'contentinfo',
  'form',
  'main',
  'navigation',
  'region',
  'search',
]);

/** Roles NVDA announces as "<name> <role>" rather than "<role> <name>". */
const NAME_FIRST = new Set([...LANDMARKS, 'dialog', 'alertdialog', 'group', 'radiogroup']);

/** Roles that need an accessible name to be usable (WAI-ARIA "name required"). */
const NAME_REQUIRED = new Set([
  'alertdialog',
  'button',
  'checkbox',
  'columnheader',
  'combobox',
  'dialog',
  'heading',
  'img',
  'image',
  'link',
  'listbox',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'meter',
  'option',
  'progressbar',
  'radio',
  'radiogroup',
  'rowheader',
  'searchbox',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'textbox',
  'tree',
  'treeitem',
]);

/** Elements that are never announced on their own. */
const NOT_ANNOUNCED = new Set([
  'html',
  'head',
  'body',
  'title',
  'meta',
  'link',
  'style',
  'script',
  'base',
  'noscript',
  'template',
]);

const CURRENT: Record<string, string> = {
  page: 'current page',
  step: 'current step',
  location: 'current location',
  date: 'current date',
  time: 'current time',
  true: 'current',
};

const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
const truncate = (text: string, max = 150) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

const aria = (element: Element, name: string) => element.getAttribute(`aria-${name}`)?.trim();

function headingLevel(element: Element): number {
  const level = Number(aria(element, 'level'));
  if (Number.isInteger(level) && level > 0) return level;
  const match = /^h([1-6])$/.exec(element.localName);
  return match ? Number(match[1]) : 2;
}

/** Elements in the accessibility tree whose closest owning ancestor is `container`. */
function ownedCount(container: Element, role: string, within: string): number {
  let count = 0;
  for (const element of container.querySelectorAll('*')) {
    if (a11y.semanticRole(element) !== role || a11y.isProgrammaticallyHidden(element)) continue;
    let owner = element.parentElement;
    while (owner && owner !== container && a11y.semanticRole(owner) !== within) {
      owner = owner.parentElement;
    }
    if (owner === container) count++;
  }
  return count;
}

function tableSize(table: Element): { rows: number; columns: number } {
  if (table.localName === 'table') {
    const rows = Array.from((table as HTMLTableElement).rows);
    const columns = Math.max(
      0,
      ...rows.map((row) => Array.from(row.cells).reduce((sum, cell) => sum + cell.colSpan, 0)),
    );
    return { rows: rows.length, columns };
  }
  const rows = Array.from(table.querySelectorAll('[role="row"]'));
  const columns = Math.max(
    0,
    ...rows.map(
      (row) =>
        row.querySelectorAll(
          '[role="cell"],[role="gridcell"],[role="columnheader"],[role="rowheader"]',
        ).length,
    ),
  );
  return { rows: rows.length, columns };
}

function isChecked(element: Element): 'true' | 'false' | 'mixed' | null {
  if (element.localName === 'input') {
    const input = element as HTMLInputElement;
    if (input.type === 'checkbox' || input.type === 'radio') {
      if (input.indeterminate) return 'mixed';
      return input.checked ? 'true' : 'false';
    }
  }
  const value = aria(element, 'checked');
  if (value === 'true' || value === 'mixed') return value;
  return 'false';
}

function isExpanded(element: Element): boolean | null {
  if (element.localName === 'summary' && element.parentElement?.localName === 'details') {
    return (element.parentElement as HTMLDetailsElement).open;
  }
  const value = aria(element, 'expanded');
  if (value === 'true') return true;
  if (value === 'false') return false;
  return null;
}

function states(element: Element, role: string): string[] {
  const result: string[] = [];
  const isTextField = role === 'textbox' || role === 'searchbox' || role === 'combobox';

  if (role === 'button' && aria(element, 'pressed')) {
    const pressed = aria(element, 'pressed');
    result.push(
      pressed === 'true' ? 'pressed' : pressed === 'mixed' ? 'half pressed' : 'not pressed',
    );
  }
  if (['checkbox', 'radio', 'menuitemcheckbox', 'menuitemradio', 'switch'].includes(role)) {
    const checked = isChecked(element);
    if (role === 'switch') result.push(checked === 'true' ? 'pressed' : 'not pressed');
    else if (checked === 'mixed') result.push('half checked');
    else if (checked === 'true') result.push('checked');
    else if (role === 'checkbox' || role === 'radio') result.push('not checked');
  }
  const expanded = isExpanded(element);
  if (expanded !== null) result.push(expanded ? 'expanded' : 'collapsed');
  const popup = aria(element, 'haspopup');
  if (popup === 'true' || popup === 'menu') result.push('submenu');
  else if (popup === 'dialog') result.push('opens dialog');
  if (aria(element, 'selected') === 'true') result.push('selected');
  const current = aria(element, 'current');
  if (current && current !== 'false') result.push(CURRENT[current] ?? 'current');
  if ((isTextField && element.localName === 'textarea') || aria(element, 'multiline') === 'true') {
    result.push('multi line');
  }
  if (element.matches(':disabled') || aria(element, 'disabled') === 'true') {
    result.push('unavailable');
  }
  if (element.hasAttribute('readonly') || aria(element, 'readonly') === 'true') {
    if (isTextField || role === 'spinbutton' || role === 'grid') result.push('read only');
  }
  if (element.hasAttribute('required') || aria(element, 'required') === 'true') {
    result.push('required');
  }
  const invalid = aria(element, 'invalid');
  if (invalid && invalid !== 'false') result.push('invalid entry');
  return result;
}

function value(element: Element, role: string): string {
  if (role === 'textbox' || role === 'searchbox' || role === 'spinbutton') {
    if (element.localName === 'input' || element.localName === 'textarea') {
      // In browse mode NVDA says nothing for an empty field ("blank" is focus mode).
      return (element as HTMLInputElement).value;
    }
  }
  if (role === 'combobox' && element.localName === 'select') {
    const select = element as HTMLSelectElement;
    return normalize(select.selectedOptions[0]?.textContent ?? '');
  }
  if (['slider', 'progressbar', 'meter', 'spinbutton', 'scrollbar'].includes(role)) {
    return aria(element, 'valuetext') || aria(element, 'valuenow') || '';
  }
  return '';
}

function roleLabel(element: Element, role: string, name: string): string {
  if (role === 'region' && !name) return ''; // An unnamed region is not a landmark.
  if (role === 'form' && !name) return '';
  if (role === 'button' && aria(element, 'pressed')) return 'toggle button';
  // Checked against real NVDA 2025 with Chrome (nvda/ workflow).
  const popup = aria(element, 'haspopup');
  if (role === 'button' && (popup === 'true' || popup === 'menu')) return 'menu button';
  if (role === 'heading') return `heading, level ${headingLevel(element)}`;
  if (role === 'list') return `list with ${ownedCount(element, 'listitem', 'list')} items`;
  if (role === 'listbox') return `list with ${ownedCount(element, 'option', 'listbox')} items`;
  if (role === 'table' || role === 'grid' || role === 'treegrid') {
    const { rows, columns } = tableSize(element);
    return `table with ${rows} rows and ${columns} columns`;
  }
  return ROLE_LABELS[role] ?? '';
}

const silent = (role: string | null, name = ''): ScreenReaderAnnouncement => ({
  reader: 'nvda',
  role,
  name,
  speech: '',
  silent: true,
  missingName: false,
});

/**
 * What NVDA announces for an element in browse mode (with Chrome, in English).
 * Returns `null` for document-level elements that are never announced on their own,
 * like `<html>`, `<head>` or `<meta>`.
 *
 * @example
 * announceNvda(document.querySelector('h2')) // { speech: 'heading, level 2, Prices', … }
 * announceNvda(document.querySelector('button.icon')) // { speech: 'button', missingName: true, … }
 */
export function announceNvda(element: Element): ScreenReaderAnnouncement | null {
  if (NOT_ANNOUNCED.has(element.localName)) return null;
  if (a11y.isProgrammaticallyHidden(element)) return silent(a11y.semanticRole(element));

  const role = a11y.semanticRole(element);
  const name = a11y.accessibleName(element);
  // NVDA reads the text of elements it has no role label for, and skips them when empty.
  const textOnly = () => {
    const text = truncate(normalize(element.textContent));
    return text
      ? { reader: 'nvda' as const, role, name, speech: text, silent: false, missingName: false }
      : silent(role, name);
  };
  if (!role || role === 'none' || role === 'presentation' || role === 'generic') return textOnly();

  const label = roleLabel(element, role, name);
  if (!label && !name && !NAME_REQUIRED.has(role)) return textOnly();
  const parts: string[] = [];
  const nameFirst = NAME_FIRST.has(role);
  if (nameFirst && name) parts.push(name);
  if (label) parts.push(label);
  parts.push(...states(element, role));
  if (!nameFirst && name) parts.push(truncate(name));
  const current = value(element, role);
  if (current && current !== name) parts.push(truncate(current));
  const description = normalize(computeAccessibleDescription(element));
  if (description && description !== name) parts.push(truncate(description));

  const speech = parts.join(', ');
  const missingName = NAME_REQUIRED.has(role) && !name;
  return { reader: 'nvda', role, name, speech, silent: speech === '', missingName };
}
