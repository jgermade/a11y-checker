// Rules that require a non-empty accessible name.
import {
  accessibleName,
  composedElements,
  isHtmlElement,
  isIncludedInAccessibilityTree,
  isProgrammaticallyHidden,
  isSvgElement,
  semanticRole,
} from '../a11y.js';
import { actUrl, defineRule, failed, passed, type NativeRule } from '../rule.js';

const PRESENTATIONAL = new Set(['none', 'presentation']);

const named = (target: Element, what: string) => {
  const name = accessibleName(target);
  return name
    ? passed(`The ${what} has the accessible name "${name}".`)
    : failed(`The ${what} has no accessible name.`);
};

export const imageName: NativeRule = defineRule({
  id: 'image-name',
  actRuleIds: ['23a2a8'],
  wcag: ['1.1.1'],
  impact: 'critical',
  description: 'Images have a non-empty accessible name, or are marked as decorative.',
  help: 'Give images a text alternative (alt), or alt="" if they are decorative',
  helpUrl: actUrl('23a2a8'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (!isHtmlElement(element)) continue;
      if (element.localName !== 'img' && semanticRole(element) !== 'img') continue;
      if (!isProgrammaticallyHidden(element)) yield element;
    }
  },
  expectation(target) {
    if (PRESENTATIONAL.has(semanticRole(target) ?? '')) {
      return passed('The image is marked as decorative.');
    }
    return named(target, 'image');
  },
});

export const buttonName: NativeRule = defineRule({
  id: 'button-name',
  actRuleIds: ['97a4e1'],
  wcag: ['4.1.2'],
  impact: 'critical',
  description: 'Buttons have a non-empty accessible name.',
  help: 'Give buttons a text label, or an aria-label when they only show an icon',
  helpUrl: actUrl('97a4e1'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (element.localName === 'input' && (element as HTMLInputElement).type === 'image') continue;
      if (semanticRole(element) === 'button' && isIncludedInAccessibilityTree(element)) {
        yield element;
      }
    }
  },
  expectation: (target) => named(target, 'button'),
});

/** Roles that are a link or inherit from it (DPUB-ARIA). */
const LINK_ROLES = new Set([
  'link',
  'doc-backlink',
  'doc-biblioref',
  'doc-glossref',
  'doc-noteref',
]);

export const linkName: NativeRule = defineRule({
  id: 'link-name',
  actRuleIds: ['c487ae'],
  wcag: ['2.4.4', '4.1.2'],
  impact: 'serious',
  description: 'Links have a non-empty accessible name.',
  help: 'Give links text that describes their purpose',
  helpUrl: actUrl('c487ae'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (!isHtmlElement(element)) continue;
      if (LINK_ROLES.has(semanticRole(element) ?? '') && isIncludedInAccessibilityTree(element)) {
        yield element;
      }
    }
  },
  expectation: (target) => named(target, 'link'),
});

const FORM_FIELD_ROLES = new Set([
  'checkbox',
  'combobox',
  'listbox',
  'menuitemcheckbox',
  'menuitemradio',
  'radio',
  'searchbox',
  'slider',
  'spinbutton',
  'switch',
  'textbox',
]);

/** Date and time inputs have no ARIA role, but are text fields for this rule. */
const DATE_INPUTS = new Set(['date', 'datetime-local', 'month', 'time', 'week']);
const fieldRole = (element: Element) =>
  semanticRole(element) ??
  (element.localName === 'input' && DATE_INPUTS.has((element as HTMLInputElement).type)
    ? 'textbox'
    : null);

export const formFieldName: NativeRule = defineRule({
  id: 'form-field-name',
  actRuleIds: ['e086e5'],
  wcag: ['4.1.2'],
  impact: 'critical',
  description: 'Form fields have a non-empty accessible name.',
  help: 'Give form fields a label (a <label> element, aria-label or aria-labelledby)',
  helpUrl: actUrl('e086e5'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (
        FORM_FIELD_ROLES.has(fieldRole(element) ?? '') &&
        isIncludedInAccessibilityTree(element)
      ) {
        yield element;
      }
    }
  },
  expectation: (target) => named(target, 'form field'),
});

export const iframeName: NativeRule = defineRule({
  id: 'iframe-name',
  actRuleIds: ['cae760'],
  wcag: ['4.1.2'],
  impact: 'serious',
  description: 'Iframes have a non-empty accessible name.',
  help: 'Give iframes a title or aria-label that describes their content',
  helpUrl: actUrl('cae760'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (element.localName !== 'iframe' || !isHtmlElement(element)) continue;
      if (!isIncludedInAccessibilityTree(element)) continue;
      if ((element as HTMLIFrameElement).tabIndex < 0 && element.hasAttribute('tabindex')) continue;
      // Marked as decorative with the role attribute, even though iframes are focusable.
      const role = element.getAttribute('role')?.trim().toLowerCase().split(/\s+/)[0] ?? '';
      if (PRESENTATIONAL.has(role)) continue;
      yield element;
    }
  },
  expectation: (target) => named(target, 'iframe'),
});

export const menuitemName: NativeRule = defineRule({
  id: 'menuitem-name',
  actRuleIds: ['m6b1q3'],
  wcag: ['4.1.2'],
  impact: 'serious',
  description: 'Menu items have a non-empty accessible name.',
  help: 'Give menu items a text label, or an aria-label when they only show an icon',
  helpUrl: actUrl('m6b1q3'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (!isHtmlElement(element)) continue;
      if (semanticRole(element) === 'menuitem' && isIncludedInAccessibilityTree(element)) {
        yield element;
      }
    }
  },
  expectation: (target) => named(target, 'menu item'),
});

const SVG_NAMED_ROLES = new Set(['img', 'graphics-document', 'graphics-symbol']);

/** The name of an SVG element: aria-labelledby or aria-label, or its <title> child. */
function svgName(element: Element): string {
  const hasAria = ['aria-labelledby', 'aria-label'].some(
    (name) => (element.getAttribute(name) ?? '').trim() !== '',
  );
  if (hasAria) {
    const name = accessibleName(element);
    if (name) return name;
  }
  for (const child of element.children) {
    if (child.localName === 'title') return child.textContent.replace(/\s+/g, ' ').trim();
  }
  return '';
}

export const svgImgName: NativeRule = defineRule({
  id: 'svg-img-name',
  actRuleIds: ['7d6734'],
  wcag: ['1.1.1'],
  impact: 'serious',
  description: 'SVG elements with an image role have a non-empty accessible name.',
  help: 'Give SVG images a <title> child or an aria-label',
  helpUrl: actUrl('7d6734'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (!isSvgElement(element)) continue;
      const role = (element.getAttribute('role') ?? '').trim().toLowerCase().split(/\s+/)[0] ?? '';
      if (SVG_NAMED_ROLES.has(role) && isIncludedInAccessibilityTree(element)) yield element;
    }
  },
  expectation(target) {
    const name = svgName(target);
    return name
      ? passed(`The SVG element has the accessible name "${name}".`)
      : failed('The SVG element has no accessible name (no <title> child or aria-label).');
  },
});

/** File extensions of images, audio and video, for objects without a type attribute. */
const MEDIA_EXTENSION =
  /\.(apng|avif|bmp|gif|ico|jpe?g|png|svg|webp|aac|flac|m4a|mp3|oga|ogg|opus|wav|weba|m4v|mov|mp4|mpe?g|ogv|webm)(?:[?#]|$)/i;

/** An object that renders an image, audio or video. */
function rendersNonTextContent(object: Element): boolean {
  const type = (object.getAttribute('type') ?? '').trim().toLowerCase();
  if (type) return /^(image|audio|video)\//.test(type);
  return MEDIA_EXTENSION.test((object.getAttribute('data') ?? '').trim());
}

export const objectAlt: NativeRule = defineRule({
  id: 'object-alt',
  actRuleIds: ['8fc3b6'],
  wcag: ['1.1.1'],
  impact: 'serious',
  description:
    'Object elements that show an image, audio or video have a non-empty accessible name.',
  help: 'Give the object a title, aria-label or aria-labelledby that describes it',
  helpUrl: actUrl('8fc3b6'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (element.localName !== 'object' || !isHtmlElement(element)) continue;
      if (element.hasAttribute('role')) continue;
      if (rendersNonTextContent(element) && isIncludedInAccessibilityTree(element)) {
        yield element;
      }
    }
  },
  expectation(target) {
    // Fallback content is not shown when the object renders, so it does not name it.
    const hasAria = ['aria-labelledby', 'aria-label'].some(
      (name) => (target.getAttribute(name) ?? '').trim() !== '',
    );
    const name =
      (hasAria ? accessibleName(target) : '') ||
      (target.getAttribute('title') ?? '').replace(/\s+/g, ' ').trim();
    return name
      ? passed(`The object has the accessible name "${name}".`)
      : failed('The object has no accessible name (no title, aria-label or aria-labelledby).');
  },
});
