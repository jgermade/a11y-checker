// Frame rules: iframes that keyboard users cannot enter (akn7bn).
import {
  composedElements,
  frameDocument,
  isHtmlElement,
  isInSequentialFocusNavigation,
  isVisible,
} from '../a11y.js';
import { actUrl, defineRule, failed, passed, type NativeRule } from '../rule.js';

/** Inert: inside an inert subtree, or outside an open modal dialog. */
function isInert(element: Element): boolean {
  if (element.closest('[inert]')) return true;
  let modal: Element | null = null;
  try {
    modal = element.ownerDocument.querySelector(':modal');
  } catch {
    // :modal is not supported: no modal dialog can be detected.
  }
  return modal !== null && !modal.contains(element);
}

/** Inside the frame's viewport: a tiny frame (like 1×1 px) shows none of its content. */
function isInViewport(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  if (!view) return false;
  const rect = element.getBoundingClientRect();
  return (
    rect.right > 0 && rect.bottom > 0 && rect.left < view.innerWidth && rect.top < view.innerHeight
  );
}

/** The frame's content has a visible element that keyboard users can Tab to. */
function hasFocusableContent(frame: Element): boolean {
  const doc = frameDocument(frame);
  if (!doc?.documentElement) return false;
  for (const element of composedElements(doc)) {
    if (isInSequentialFocusNavigation(element) && isVisible(element) && isInViewport(element)) {
      return true;
    }
  }
  return false;
}

export const frameFocusableContent: NativeRule = defineRule({
  id: 'frame-focusable-content',
  actRuleIds: ['akn7bn'],
  wcag: ['2.1.1'],
  impact: 'serious',
  description: 'Iframes with interactive content are not removed from the keyboard order.',
  help: 'Remove the negative tabindex from iframes that contain links, buttons or form fields',
  helpUrl: actUrl('akn7bn'),
  *applicability({ document }) {
    for (const element of composedElements(document)) {
      if (element.localName !== 'iframe' || !isHtmlElement(element)) continue;
      if (!isVisible(element) || isInert(element)) continue;
      if (hasFocusableContent(element)) yield element;
    }
  },
  expectation(target) {
    const tabindex = Number.parseInt(target.getAttribute('tabindex') ?? '', 10);
    return Number.isInteger(tabindex) && tabindex < 0
      ? failed(
          `The iframe has tabindex="${tabindex}", so keyboard and screen reader users cannot Tab into its links, buttons or fields.`,
        )
      : passed('The iframe is in the keyboard order.');
  },
});
