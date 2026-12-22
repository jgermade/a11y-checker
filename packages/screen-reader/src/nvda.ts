// A model of what NVDA says for an element in browse mode, with Chrome, at default
// verbosity, in English or Spanish. It is computed from the accessibility tree (role,
// name, states and description), so it shows what NVDA *can* say: if the role or name
// is missing here, it is missing for NVDA too. Wording follows NVDA's role and state
// labels (labels.ts); exact phrasing, punctuation and order can differ between NVDA
// versions.
import type { NvdaLanguage, ScreenReaderAnnouncement } from '@a11y-checker/core';
import { a11y } from '@a11y-checker/engine-native';
import { computeAccessibleDescription } from 'dom-accessibility-api';
import { LABELS, type Labels } from './labels.js';

export const LANDMARKS = new Set([
  'banner',
  'complementary',
  'contentinfo',
  'form',
  'main',
  'navigation',
  'region',
  'search',
]);

/**
 * Roles NVDA announces as "<name> <role>" rather than "<role> <name>". Checked against
 * real NVDA: landmarks ("Main menu, navigation landmark") and progress bars ("Upload,
 * progress bar, 40"), but not dialogs ("dialog, Settings").
 */
const NAME_FIRST = new Set([...LANDMARKS, 'group', 'radiogroup', 'progressbar']);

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
export const NOT_ANNOUNCED = new Set([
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

export const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
const truncate = (text: string, max: number) =>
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

function states(element: Element, role: string, labels: Labels): string[] {
  const result: string[] = [];
  const state = labels.states;
  const isTextField = role === 'textbox' || role === 'searchbox' || role === 'combobox';

  if (role === 'button' && aria(element, 'pressed')) {
    const pressed = aria(element, 'pressed');
    result.push(
      pressed === 'true'
        ? state.pressed
        : pressed === 'mixed'
          ? state.halfPressed
          : state.notPressed,
    );
  }
  if (['checkbox', 'radio', 'menuitemcheckbox', 'menuitemradio', 'switch'].includes(role)) {
    const checked = isChecked(element);
    // Checked against real NVDA: "switch, on" / "conmutador, activado".
    if (role === 'switch') result.push(checked === 'true' ? state.on : state.off);
    else if (checked === 'mixed') result.push(state.halfChecked);
    else if (checked === 'true') result.push(state.checked);
    else if (role === 'checkbox' || role === 'radio') result.push(state.notChecked);
  }
  const expanded = isExpanded(element);
  if (expanded !== null) result.push(expanded ? state.expanded : state.collapsed);
  const popup = aria(element, 'haspopup');
  if (popup === 'true' || popup === 'menu') result.push(state.subMenu);
  else if (popup === 'dialog') result.push(state.opensDialog);
  if (aria(element, 'selected') === 'true') result.push(state.selected);
  const current = aria(element, 'current');
  if (current && current !== 'false') {
    result.push(labels.current[current] ?? labels.current.true ?? '');
  }
  if ((isTextField && element.localName === 'textarea') || aria(element, 'multiline') === 'true') {
    result.push(state.multiLine);
  }
  if (element.matches(':disabled') || aria(element, 'disabled') === 'true') {
    result.push(state.unavailable);
  }
  if (element.hasAttribute('readonly') || aria(element, 'readonly') === 'true') {
    if (isTextField || role === 'spinbutton' || role === 'grid') result.push(state.readOnly);
  }
  if (element.hasAttribute('required') || aria(element, 'required') === 'true') {
    result.push(state.required);
  }
  const invalid = aria(element, 'invalid');
  if (invalid && invalid !== 'false') result.push(state.invalidEntry);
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
    const ariaValue = aria(element, 'valuetext') || aria(element, 'valuenow');
    if (ariaValue) return ariaValue;
    // A native range input: NVDA reads its value ("Volume, slider, 30").
    if (element.localName === 'input') return (element as HTMLInputElement).value;
    return '';
  }
  return '';
}

function roleLabel(element: Element, role: string, name: string, labels: Labels): string {
  if (role === 'region' && !name) return ''; // An unnamed region is not a landmark.
  if (role === 'form' && !name) return '';
  if (role === 'button' && aria(element, 'pressed')) return labels.toggleButton;
  // Checked against real NVDA 2025 with Chrome (nvda/ workflow).
  const popup = aria(element, 'haspopup');
  if (role === 'button' && (popup === 'true' || popup === 'menu')) return labels.menuButton;
  if (role === 'heading') return labels.heading(headingLevel(element));
  if (role === 'list') return labels.list(ownedCount(element, 'listitem', 'list'));
  if (role === 'listbox') return labels.list(ownedCount(element, 'option', 'listbox'));
  if (role === 'table' || role === 'grid' || role === 'treegrid') {
    const { rows, columns } = tableSize(element);
    return labels.table(rows, columns);
  }
  const landmark = labels.landmarks[role];
  if (landmark) return labels.landmark(landmark);
  return labels.roles[role] ?? '';
}

/** The role and the states of an element, as NVDA says them, without its name. */
export function roleAndStates(element: Element, role: string, labels: Labels): string[] {
  return [roleLabel(element, role, '', labels), ...states(element, role, labels)].filter(Boolean);
}

export interface AnnounceOptions {
  /** NVDA's language: `'en'` (default) or `'es'`. */
  language?: NvdaLanguage;
  /** Longer names, values and texts are cut to this many characters. Default: 150. */
  maxLength?: number;
}

const silent = (
  language: NvdaLanguage,
  role: string | null,
  name = '',
): ScreenReaderAnnouncement => ({
  reader: 'nvda',
  language,
  role,
  name,
  speech: '',
  silent: true,
  missingName: false,
});

/**
 * What NVDA announces for an element in browse mode (with Chrome), in English or, with
 * `{ language: 'es' }`, in Spanish.
 * Returns `null` for document-level elements that are never announced on their own,
 * like `<html>`, `<head>` or `<meta>`.
 *
 * @example
 * announceNvda(document.querySelector('h2')) // { speech: 'heading, level 2, Prices', … }
 * announceNvda(document.querySelector('button.icon')) // { speech: 'button', missingName: true, … }
 * announceNvda(document.querySelector('h2'), { language: 'es' }) // { speech: 'encabezado, nivel 2, Precios', … }
 */
export function announceNvda(
  element: Element,
  options: AnnounceOptions = {},
): ScreenReaderAnnouncement | null {
  const language = options.language ?? 'en';
  const labels = LABELS[language];
  const cut = (text: string) => truncate(text, options.maxLength ?? 150);
  if (NOT_ANNOUNCED.has(element.localName)) return null;
  if (a11y.isProgrammaticallyHidden(element)) {
    return silent(language, a11y.semanticRole(element));
  }

  const role = a11y.semanticRole(element);
  const name = a11y.accessibleName(element);
  // NVDA reads the text of elements it has no role label for, and skips them when empty.
  const textOnly = () => {
    const text = cut(normalize(element.textContent));
    return text
      ? {
          reader: 'nvda' as const,
          language,
          role,
          name,
          speech: text,
          silent: false,
          missingName: false,
        }
      : silent(language, role, name);
  };
  if (!role || role === 'none' || role === 'presentation' || role === 'generic') return textOnly();

  // NVDA skips images without a name in browse mode (checked against real NVDA: it
  // says nothing for <img> without alt).
  if ((role === 'img' || role === 'image') && !name) {
    return { ...silent(language, role), missingName: true };
  }

  const label = roleLabel(element, role, name, labels);
  if (!label && !name && !NAME_REQUIRED.has(role)) return textOnly();
  const parts: string[] = [];
  const nameFirst = NAME_FIRST.has(role);
  if (nameFirst && name) parts.push(name);
  if (label) parts.push(label);
  parts.push(...states(element, role, labels));
  if (!nameFirst && name) parts.push(cut(name));
  const current = value(element, role);
  if (current && current !== name) parts.push(cut(current));
  const description = normalize(computeAccessibleDescription(element));
  if (description && description !== name) parts.push(cut(description));

  const speech = parts.join(', ');
  const missingName = NAME_REQUIRED.has(role) && !name;
  return { reader: 'nvda', language, role, name, speech, silent: speech === '', missingName };
}
