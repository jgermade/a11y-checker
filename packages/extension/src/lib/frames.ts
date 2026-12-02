import { summarize, type CheckResult, type Impact, type NodeTarget } from '@a11y-checker/core';

/**
 * A frame of the inspected page, as listed for the frame picker.
 *
 * `key` identifies the frame by its position: `''` is the top document, `'2'` the third
 * frame element of the top document (in tree order, through open shadow roots), and
 * `'2.0'` the first frame element inside that one. Frames inside cross-origin frames
 * cannot be listed: their results belong to the cross-origin frame.
 */
export interface PageFrame {
  key: string;
  /** 0 for the top document, 1 for its frames, and so on. */
  depth: number;
  /** A short description: the frame's title, name, id or URL. */
  label: string;
  url: string;
  /** Its document cannot be reached from the top document (other origin, sandbox). */
  crossOrigin: boolean;
}

// The two functions below are serialized and run in the inspected page's top frame
// (`scripting.executeScript`). They must be self-contained: no imports and no
// references to outer variables, so their helpers are repeated inside each of them.

/** Lists the frames of the page, top document first, in tree order. */
export function listFrames(): PageFrame[] {
  const frameElements = (doc: Document): HTMLIFrameElement[] => {
    const found: HTMLIFrameElement[] = [];
    const walk = (root: Document | ShadowRoot) => {
      for (const element of root.querySelectorAll('*')) {
        if (element.localName === 'iframe' || element.localName === 'frame') {
          found.push(element as HTMLIFrameElement);
        }
        if (element.shadowRoot) walk(element.shadowRoot);
      }
    };
    walk(doc);
    return found;
  };
  const innerDocument = (frame: HTMLIFrameElement): Document | null => {
    try {
      return frame.contentDocument;
    } catch {
      return null;
    }
  };
  const describe = (frame: HTMLIFrameElement): string => {
    const text = (value: string | null) => value?.replace(/\s+/g, ' ').trim() ?? '';
    const doc = innerDocument(frame);
    return (
      text(frame.getAttribute('title')) ||
      text(frame.getAttribute('name')) ||
      text(doc?.title ?? null) ||
      (frame.id ? `#${frame.id}` : '') ||
      text(frame.getAttribute('src')) ||
      (frame.hasAttribute('srcdoc') ? '(inline document)' : '(empty frame)')
    );
  };

  const frames: PageFrame[] = [
    {
      key: '',
      depth: 0,
      label: document.title.trim() || location.href,
      url: location.href,
      crossOrigin: false,
    },
  ];
  const visit = (doc: Document, parentKey: string, depth: number) => {
    frameElements(doc).forEach((frame, index) => {
      const key = parentKey === '' ? String(index) : `${parentKey}.${index}`;
      const inner = innerDocument(frame);
      let url: string;
      try {
        url = inner?.location.href ?? frame.src;
      } catch {
        url = frame.src;
      }
      frames.push({ key, depth, label: describe(frame), url, crossOrigin: !inner });
      if (inner) visit(inner, key, depth + 1);
    });
  };
  visit(document, '', 1);
  return frames;
}

/**
 * The frame key of each frame path. A frame path is the frame part of a node target
 * (`target.slice(0, -1)`): one selector chain per frame level. Returns `null` for a
 * path whose first frame cannot be found. A path that goes into a cross-origin frame
 * gets the key of that frame.
 */
export function frameKeysForPaths(paths: string[][][]): (string | null)[] {
  const frameElements = (doc: Document): Element[] => {
    const found: Element[] = [];
    const walk = (root: Document | ShadowRoot) => {
      for (const element of root.querySelectorAll('*')) {
        if (element.localName === 'iframe' || element.localName === 'frame') found.push(element);
        if (element.shadowRoot) walk(element.shadowRoot);
      }
    };
    walk(doc);
    return found;
  };
  const resolveChain = (doc: Document, chain: string[]): Element | null => {
    let scope: Document | ShadowRoot = doc;
    let element: Element | null = null;
    for (const [index, selector] of chain.entries()) {
      try {
        element = scope.querySelector(selector);
      } catch {
        return null;
      }
      if (!element) return null;
      if (index < chain.length - 1) {
        if (!element.shadowRoot) return null;
        scope = element.shadowRoot;
      }
    }
    return element;
  };

  return paths.map((path) => {
    let doc: Document | null = document;
    let key = '';
    for (const [level, chain] of path.entries()) {
      if (!doc) break; // inside a cross-origin frame: keep that frame's key
      const frame = resolveChain(doc, chain);
      const index = frame ? frameElements(doc).indexOf(frame) : -1;
      if (index === -1) return level === 0 ? null : key;
      key = key === '' ? String(index) : `${key}.${index}`;
      try {
        doc = (frame as HTMLIFrameElement).contentDocument;
      } catch {
        doc = null;
      }
    }
    return key;
  });
}

/** The frame path of a node target, as a string usable as a map key. */
export const framePathOf = (target: NodeTarget): string => JSON.stringify(target.slice(0, -1));

const IMPACT_ORDER: readonly Impact[] = ['minor', 'moderate', 'serious', 'critical'];

/**
 * Keeps only the nodes in the selected frames, drops issues left without nodes (except
 * passes and inapplicable rules, which have none), and recomputes each issue's impact
 * and the summary.
 *
 * @param keyOfPath - frame key of each frame path (see `framePathOf`).
 */
export function filterResultByFrames(
  result: CheckResult,
  selected: readonly string[],
  keyOfPath: ReadonlyMap<string, string | null>,
): CheckResult {
  const keep = new Set(selected);
  const issues = result.issues.flatMap((issue) => {
    if (issue.nodes.length === 0) return [issue];
    const nodes = issue.nodes.filter((node) => {
      const key = keyOfPath.get(framePathOf(node.target));
      return key !== undefined && key !== null && keep.has(key);
    });
    if (nodes.length === 0) return [];
    const filtered = { ...issue, nodes };
    const impacts = nodes.flatMap((node) => (node.impact ? [node.impact] : []));
    if (impacts.length > 0) {
      filtered.impact = impacts.reduce((a, b) =>
        IMPACT_ORDER.indexOf(b) > IMPACT_ORDER.indexOf(a) ? b : a,
      );
    }
    return [filtered];
  });
  return { ...result, issues, summary: summarize(issues) };
}
