// Structure rules: the parent/child relationships of ARIA roles (ff89c9, bc4a75),
// widgets whose children are presentational (307n5z), and decorative elements (46ca7f).
// Screen readers build lists, menus, tabs, tables and trees from these relationships.
import { roles, type ARIARoleDefinitionKey } from 'aria-query';
import { getRole } from 'dom-accessibility-api';
import {
  composedElements,
  flatParent,
  isFocusableElement,
  isHtmlElement,
  isInSequentialFocusNavigation,
  isIncludedInAccessibilityTree,
  isProgrammaticallyHidden,
  isSvgElement,
  semanticRole,
} from '../a11y.js';
import { actUrl, defineRule, failed, passed, type NativeRule } from '../rule.js';

const PRESENTATIONAL = new Set(['none', 'presentation']);

/** The parts of aria-query's role data these rules use (some are missing from its types). */
interface RoleData {
  abstract: boolean;
  requiredContextRole?: string[];
  requiredOwnedElements?: string[][];
  childrenPresentational?: boolean;
}

const definition = (role: string) =>
  roles.get(role as ARIARoleDefinitionKey) as RoleData | undefined;

/** Global ARIA attributes: an element with one of them cannot be presentational. */
const GLOBAL_ATTRIBUTES = [
  'aria-atomic',
  'aria-busy',
  'aria-controls',
  'aria-describedby',
  'aria-details',
  'aria-dropeffect',
  'aria-flowto',
  'aria-grabbed',
  'aria-keyshortcuts',
  'aria-label',
  'aria-labelledby',
  'aria-live',
  'aria-owns',
  'aria-relevant',
  'aria-roledescription',
];

const hasGlobalAttribute = (element: Element) =>
  GLOBAL_ATTRIBUTES.some((name) => (element.getAttribute(name) ?? '').trim() !== '');

const tokens = (value: string | null) => (value ?? '').trim().split(/\s+/).filter(Boolean);

/** The first role token of the role attribute that WAI-ARIA defines, if any. */
function explicitRoleToken(element: Element): string | null {
  for (const token of tokens(element.getAttribute('role'))) {
    const role = token.toLowerCase();
    const known = definition(role);
    if (known && !known.abstract) return role;
  }
  return null;
}

/** The role the element would have without its role attribute. */
function implicitRole(element: Element): string | null {
  const clone = element.cloneNode(false) as Element;
  clone.removeAttribute('role');
  return getRole(clone);
}

/** The explicit semantic role: set by the role attribute, and different from the implicit one. */
function explicitSemanticRole(element: Element): string | null {
  const token = explicitRoleToken(element);
  if (!token || semanticRole(element) !== token) return null;
  return implicitRole(element) === token ? null : token;
}

/** Ignored in the accessibility tree: role none/presentation that is not overridden. */
const isPresentational = (element: Element) =>
  PRESENTATIONAL.has(semanticRole(element) ?? '') &&
  !isFocusableElement(element) &&
  !hasGlobalAttribute(element);

/** The element that owns `element` through aria-owns, in the same tree. */
function ariaOwner(element: Element): Element | null {
  const id = element.getAttribute('id');
  if (!id) return null;
  const root = element.getRootNode() as Document | ShadowRoot;
  for (const owner of root.querySelectorAll('[aria-owns]')) {
    if (tokens(owner.getAttribute('aria-owns')).includes(id)) return owner;
  }
  return null;
}

/**
 * The closest ancestor in the accessibility tree, following aria-owns. Presentational
 * elements and plain containers without a role (no ARIA attributes, not focusable)
 * are skipped, as browsers leave them out of the tree.
 */
function accessibilityParent(element: Element): Element | null {
  let current = ariaOwner(element) ?? flatParent(element);
  while (current) {
    const role = semanticRole(current);
    const skipped =
      isPresentational(current) ||
      ((role === null || role === 'generic') &&
        !isFocusableElement(current) &&
        !current.getAttributeNames().some((name) => name.startsWith('aria-')));
    if (!skipped) return current;
    current = ariaOwner(current) ?? flatParent(current);
  }
  return null;
}

/** DOM children in the flat tree: shadow root content, or slotted elements for slots. */
function flatChildren(element: Element): Element[] {
  if (element.shadowRoot) return Array.from(element.shadowRoot.children);
  if (element.localName === 'slot') {
    const assigned = (element as HTMLSlotElement).assignedElements();
    if (assigned.length > 0) return assigned;
  }
  return Array.from(element.children);
}

/** Children in the accessibility tree: DOM children not owned elsewhere, plus aria-owns. */
function accessibilityChildren(element: Element): Element[] {
  const root = element.getRootNode() as Document | ShadowRoot;
  const owned = tokens(element.getAttribute('aria-owns'))
    .map((id) => root.getElementById(id))
    .filter((owned): owned is HTMLElement => owned !== null);
  const children = flatChildren(element).filter((child) => {
    const owner = ariaOwner(child);
    return !owner || owner === element;
  });
  const result: Element[] = [];
  for (const child of [...children, ...owned.filter((o) => !children.includes(o))]) {
    if (isProgrammaticallyHidden(child)) continue;
    if (isPresentational(child)) result.push(...accessibilityChildren(child));
    else result.push(child);
  }
  return result;
}

const roleList = (list: readonly string[]) => list.map((role) => `"${role}"`).join(', ');

export const ariaRequiredParent: NativeRule = defineRule({
  id: 'aria-required-parent',
  actRuleIds: ['ff89c9'],
  wcag: ['1.3.1'],
  impact: 'critical',
  description: 'Elements with an ARIA role that needs a specific parent role are inside it.',
  help: 'Put the element inside its required parent role (a listitem in a list, a tab in a tablist, an option in a listbox…)',
  helpUrl: actUrl('ff89c9'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (!isHtmlElement(element) && !isSvgElement(element)) continue;
      const role = explicitSemanticRole(element);
      if (!role || !definition(role)?.requiredContextRole?.length) continue;
      if (isIncludedInAccessibilityTree(element)) yield element;
    }
  },
  expectation(target) {
    const role = semanticRole(target) ?? '';
    const required = definition(role)?.requiredContextRole ?? [];
    const parent = accessibilityParent(target);
    const parentRole = parent ? semanticRole(parent) : null;
    if (parentRole && (required as readonly string[]).includes(parentRole)) {
      return passed(`The "${role}" element is inside a "${parentRole}" element.`);
    }
    return failed(
      `The "${role}" element must be inside an element with role ${roleList(required)}, but its parent in the accessibility tree ${
        parentRole ? `has role "${parentRole}"` : 'has no role'
      }. Screen readers cannot tell what it belongs to.`,
    );
  },
});

/** Owned element roles allowed directly, and container roles that hold them (group, rowgroup). */
function ownedRoles(role: string): { direct: Set<string>; containers: Set<string> } {
  const combos = definition(role)?.requiredOwnedElements ?? [];
  const direct = new Set(combos.map((combo) => combo[0] ?? ''));
  const containers = new Set(combos.flatMap((combo) => combo.slice(1)));
  // ARIA 1.3: tables can own a caption.
  if (['table', 'grid', 'treegrid'].includes(role)) direct.add('caption');
  return { direct, containers };
}

/** Elements without a role that never hold content (table columns, scripts). */
const NO_CONTENT = new Set(['col', 'colgroup', 'script', 'style', 'template']);

function wrongChildren(element: Element, direct: Set<string>, containers: Set<string>): Element[] {
  const wrong: Element[] = [];
  for (const child of accessibilityChildren(element)) {
    // dom-accessibility-api gives <caption> no role; HTML-AAM maps it to "caption".
    const role = semanticRole(child) ?? (child.localName === 'caption' ? 'caption' : null);
    if (role && direct.has(role)) continue;
    if (role && containers.has(role)) {
      wrong.push(...wrongChildren(child, direct, containers));
      continue;
    }
    if (!role && NO_CONTENT.has(child.localName)) continue;
    wrong.push(child);
  }
  return wrong;
}

export const ariaRequiredChildren: NativeRule = defineRule({
  id: 'aria-required-children',
  actRuleIds: ['bc4a75'],
  wcag: ['1.3.1'],
  impact: 'critical',
  description: 'Elements with an ARIA role that needs specific child roles only contain them.',
  help: 'Only put the required child roles in the element (listitems in a list, tabs in a tablist, options in a listbox…)',
  helpUrl: actUrl('bc4a75'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (!isHtmlElement(element) && !isSvgElement(element)) continue;
      const role = semanticRole(element);
      if (!role || !definition(role)?.requiredOwnedElements?.length) continue;
      if (element.getAttribute('aria-busy')?.trim().toLowerCase() === 'true') continue;
      if (isIncludedInAccessibilityTree(element)) yield element;
    }
  },
  expectation(target) {
    const role = semanticRole(target) ?? '';
    const { direct, containers } = ownedRoles(role);
    const wrong = wrongChildren(target, direct, containers);
    if (wrong.length === 0) {
      return passed(`The "${role}" element only contains allowed child roles.`);
    }
    const found = [...new Set(wrong.map((child) => semanticRole(child) ?? `<${child.localName}>`))];
    return failed(
      `The "${role}" element contains ${found.map((f) => (f.startsWith('<') ? f : `"${f}"`)).join(', ')}, but may only contain ${roleList([...direct])}. Screen readers announce wrong item counts or skip the content.`,
    );
  },
});

/** Roles whose children are presentational (WAI-ARIA "Children Presentational: True"). */
const CHILDREN_PRESENTATIONAL = new Set(
  [...roles.entries()]
    .filter(([, role]) => (role as RoleData).childrenPresentational)
    .map(([name]) => name as string),
);

export const nestedInteractive: NativeRule = defineRule({
  id: 'nested-interactive',
  actRuleIds: ['307n5z'],
  wcag: ['4.1.2'],
  impact: 'serious',
  description:
    'Elements whose children are presentational (buttons, tabs, checkboxes…) contain nothing focusable.',
  help: 'Move links, buttons and other focusable elements out of buttons, tabs, checkboxes and images',
  helpUrl: actUrl('307n5z'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (!CHILDREN_PRESENTATIONAL.has(semanticRole(element) ?? '')) continue;
      if (isIncludedInAccessibilityTree(element)) yield element;
    }
  },
  expectation(target) {
    const role = semanticRole(target) ?? '';
    for (const element of composedElements(target)) {
      if (element !== target && isInSequentialFocusNavigation(element)) {
        return failed(
          `The "${role}" element contains a focusable <${element.localName}>. Its content is not announced as separate elements, so screen readers do not announce what that element is.`,
        );
      }
    }
    return passed(`The "${role}" element contains nothing focusable.`);
  },
});

/** Marked as decorative: role none/presentation, or an image with alt="". */
const isMarkedDecorative = (element: Element) =>
  PRESENTATIONAL.has(explicitRoleToken(element) ?? '') ||
  (isHtmlElement(element) && element.localName === 'img' && element.getAttribute('alt') === '');

export const presentationRoleConflict: NativeRule = defineRule({
  id: 'presentation-role-conflict',
  actRuleIds: ['46ca7f'],
  wcag: [],
  impact: 'minor',
  description: 'Elements marked as decorative are not exposed to assistive technologies.',
  help: 'Remove aria-label, aria-labelledby and other global ARIA attributes from decorative elements, or do not mark them as decorative',
  helpUrl: actUrl('46ca7f'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (isMarkedDecorative(element)) yield element;
    }
  },
  expectation(target) {
    if (!isIncludedInAccessibilityTree(target)) {
      return passed('The decorative element is not in the accessibility tree.');
    }
    if (isPresentational(target)) {
      return passed('The decorative element has the role "none" or "presentation".');
    }
    const role = semanticRole(target);
    const reason = isFocusableElement(target)
      ? 'it is focusable'
      : 'it has global ARIA attributes (such as aria-label)';
    return failed(
      `The element is marked as decorative, but ${reason}, so browsers expose it${
        role && !PRESENTATIONAL.has(role) ? ` as "${role}"` : ''
      } and screen readers announce it.`,
    );
  },
});
