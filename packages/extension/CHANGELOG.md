# @a11y-checker/extension

## 0.3.1

### Patch Changes

- Updated dependencies [65432be]
  - @a11y-checker/engine-native@0.3.1
  - @a11y-checker/core@0.3.1
  - @a11y-checker/engine-ibm@0.3.1
  - @a11y-checker/sdk@0.3.1

## 0.3.0

### Minor Changes

- 56317ce: `readNvda(document)`: what NVDA says when it reads a whole page from top to bottom, line by line, in English or Spanish. The extension has a new Screen reader view that lists those lines, filters them by kind (headings, landmarks, links, elements without a name…), highlights each one in the page, and reads them aloud with a voice of the system. `announceNvda()` has a new `maxLength` option.

### Patch Changes

- Updated dependencies [56317ce]
  - @a11y-checker/sdk@0.3.0
  - @a11y-checker/core@0.3.0
  - @a11y-checker/engine-ibm@0.3.0
  - @a11y-checker/engine-native@0.3.0

## 0.2.5

### Patch Changes

- cb79db8: Panel: a one-line header (Check page, profile, Export as a button with a format select, and a Settings button whose panel floats over the results); selects styled with customizable select (`<selectedcontent>`, `appearance: base-select`) where supported (Chrome), native elsewhere (Firefox); Engines and Frames as dropdowns of checkboxes; more color (impact stripes and tints on issues, colored group headings, selectors and HTML in their own tone); and the Highlight and Inspect buttons always at the start of each element's row.
- @a11y-checker/core@0.2.5
  - @a11y-checker/engine-ibm@0.2.5
  - @a11y-checker/engine-native@0.2.5
  - @a11y-checker/sdk@0.2.5

## 0.2.4

### Patch Changes

- Updated dependencies
  - @a11y-checker/core@0.2.4
  - @a11y-checker/engine-ibm@0.2.4
  - @a11y-checker/engine-native@0.2.4
  - @a11y-checker/sdk@0.2.4

## 0.2.3

### Patch Changes

- 37775e9: Frame picker in the DevTools panel: when the page has iframes, choose to check _All frames_ or _Only these frames_ (top document, nested same-origin frames and frames inside shadow DOM, each with a checkbox). Results, the summary and exported reports only include the chosen frames.
- 37775e9: Panel redesign for more room and clearer priorities: a compact header (Check page, profile, export) with the other settings in a collapsible Settings section and a one-line summary; a distinct severity scale (critical filled, serious, moderate and minor outlined in their own tones, also in dark mode); impact counters that filter the results; issue rows with the title in its own column and the element count on the right, without the impact badge when grouped by impact; and each element's selector and actions on one row.
- @a11y-checker/core@0.2.3
  - @a11y-checker/engine-ibm@0.2.3
  - @a11y-checker/engine-native@0.2.3
  - @a11y-checker/sdk@0.2.3

## 0.2.2

### Patch Changes

- Updated dependencies
  - @a11y-checker/core@0.2.2
  - @a11y-checker/engine-ibm@0.2.2
  - @a11y-checker/engine-native@0.2.2
  - @a11y-checker/sdk@0.2.2

## 0.2.1

### Patch Changes

- 8b789ff: New `nvda` profile (`profile: 'nvda'`, `--profile nvda` in the CLI, a Profile selector in the extension). It reports only the issues that affect NVDA and other screen reader users, turns on non-visual best practices, and adds to every failing node what NVDA announces for it (`IssueNode.screenReader`), shown in every reporter. The new `@a11y-checker/screen-reader` package computes the announcement (`announceNvda()`).
- 8b789ff: NVDA announcements in Spanish: `nvdaLanguage: 'es'` (CLI: `--nvda-language es`, extension: "NVDA language" selector) uses NVDA's own Spanish wording, from its official translation. `announceNvda(element, { language: 'es' })` in `@a11y-checker/screen-reader`; announcements now carry their `language`. Also fixes the singular in English counts ("list with 1 item").
- Updated dependencies [58eace7]
- Updated dependencies [58eace7]
- Updated dependencies [8b789ff]
- Updated dependencies [58eace7]
- Updated dependencies [8b789ff]
- Updated dependencies [8b789ff]
  - @a11y-checker/engine-native@0.2.1
  - @a11y-checker/core@0.2.1
  - @a11y-checker/sdk@0.2.1
  - @a11y-checker/engine-ibm@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies
  - @a11y-checker/core@0.2.0
  - @a11y-checker/engine-ibm@0.2.0
  - @a11y-checker/engine-native@0.2.0
  - @a11y-checker/sdk@0.2.0

## 0.0.2

### Patch Changes

- Updated dependencies
  - @a11y-checker/core@0.0.2
  - @a11y-checker/engine-ibm@0.0.2
  - @a11y-checker/engine-native@0.0.2
  - @a11y-checker/sdk@0.0.2

## 0.0.1

### Patch Changes

- ec94e54: Add the IBM Equal Access engine (`@a11y-checker/engine-ibm`) and merge duplicate issues across engines (`dedupe`, on by default). Merged issues list `relatedRules`, and each merged node lists the `engines` that reported it. New `getNodeTarget()` and `resolveTarget()` helpers. Reporters show related rules and engines. In the extension, engines can be chosen in the settings, and results can be filtered by engine.
- ec94e54: First release. The core provides the result model, config, runner and WCAG data. The axe-core engine provider is included. The SDK provides `check()`, `createChecker()`, an injectable IIFE bundle, and JSON, SARIF and HTML reporters. The browser extension (Chrome and Firefox) adds a DevTools panel to check pages, highlight and inspect elements, and export reports.
- ec94e54: Add `@a11y-checker/engine-native`, a11y-checker's own engine. It has 12 rules that implement W3C ACT rules (image, button, link, form field and iframe names; page and element language; page title; aria-hidden focus; valid roles; label in name). All 204 official ACT test cases of these rules are consistent. It comes with an ACT test harness, an EARL report and a benchmark against axe-core and IBM Equal Access.

  The Playwright adapter, the CLI (`--engines native`) and the extension can run it. Core adds `createScopeFilter()` and `composedAncestors()`, which the IBM engine now uses.

- 79baa73: The DevTools panel waits for the stored settings before showing its controls, so a change made right after opening it is no longer overwritten.
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
  - @a11y-checker/sdk@0.0.1
  - @a11y-checker/core@0.0.1
  - @a11y-checker/engine-ibm@0.0.1
  - @a11y-checker/engine-native@0.0.1
