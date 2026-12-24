# @a11y-checker/sdk

## 0.3.1

### Patch Changes

- @a11y-checker/core@0.3.1
  - @a11y-checker/engine-axe@0.3.1
  - @a11y-checker/screen-reader@0.3.1

## 0.3.0

### Minor Changes

- 56317ce: `readNvda(document)`: what NVDA says when it reads a whole page from top to bottom, line by line, in English or Spanish. The extension has a new Screen reader view that lists those lines, filters them by kind (headings, landmarks, links, elements without a name…), highlights each one in the page, and reads them aloud with a voice of the system. `announceNvda()` has a new `maxLength` option.

### Patch Changes

- Updated dependencies [56317ce]
  - @a11y-checker/screen-reader@0.3.0
  - @a11y-checker/core@0.3.0
  - @a11y-checker/engine-axe@0.3.0

## 0.2.5

### Patch Changes

- @a11y-checker/core@0.2.5
  - @a11y-checker/engine-axe@0.2.5
  - @a11y-checker/screen-reader@0.2.5

## 0.2.4

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.4
  - @a11y-checker/engine-axe@0.2.4
  - @a11y-checker/screen-reader@0.2.4

## 0.2.3

### Patch Changes

- @a11y-checker/core@0.2.3
  - @a11y-checker/engine-axe@0.2.3
  - @a11y-checker/screen-reader@0.2.3

## 0.2.2

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.2
  - @a11y-checker/engine-axe@0.2.2
  - @a11y-checker/screen-reader@0.2.2

## 0.2.1

### Patch Changes

- 8b789ff: New `nvda` profile (`profile: 'nvda'`, `--profile nvda` in the CLI, a Profile selector in the extension). It reports only the issues that affect NVDA and other screen reader users, turns on non-visual best practices, and adds to every failing node what NVDA announces for it (`IssueNode.screenReader`), shown in every reporter. The new `@a11y-checker/screen-reader` package computes the announcement (`announceNvda()`).
- Updated dependencies [8b789ff]
- Updated dependencies [8b789ff]
  - @a11y-checker/core@0.2.1
  - @a11y-checker/screen-reader@0.2.1
  - @a11y-checker/engine-axe@0.2.1

## 0.2.0

### Minor Changes

- Maintenance release.

### Patch Changes

- Updated dependencies
  - @a11y-checker/core@0.2.0
  - @a11y-checker/engine-axe@0.2.0

## 0.0.2

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.0.2
  - @a11y-checker/engine-axe@0.0.2

## 0.0.1

### Patch Changes

- ec94e54: E2E integrations:

  - `@a11y-checker/matchers`: `toBeAccessible()` and `toHaveNoViolations()` for Vitest and Jest.
  - `@a11y-checker/playwright`: `checkA11y(page | locator)` and the `toBeAccessible()` matcher, with reports attached to the test.
  - `@a11y-checker/cypress`: `cy.checkA11y()`.
  - `@a11y-checker/cli`: the `a11y-checker` command, with text, JSON, SARIF and HTML output and exit codes for CI.
  - SDK: `check({ element })` checks a single element. New `toText()`, `formatIssues()` and `violationsAtLeast()` reporters. The browser bundle exports `createAxeEngine` and `toText`.

- ec94e54: Add the IBM Equal Access engine (`@a11y-checker/engine-ibm`) and merge duplicate issues across engines (`dedupe`, on by default). Merged issues list `relatedRules`, and each merged node lists the `engines` that reported it. New `getNodeTarget()` and `resolveTarget()` helpers. Reporters show related rules and engines. In the extension, engines can be chosen in the settings, and results can be filtered by engine.
- ec94e54: First release. The core provides the result model, config, runner and WCAG data. The axe-core engine provider is included. The SDK provides `check()`, `createChecker()`, an injectable IIFE bundle, and JSON, SARIF and HTML reporters. The browser extension (Chrome and Firefox) adds a DevTools panel to check pages, highlight and inspect elements, and export reports.
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
  - @a11y-checker/core@0.0.1
  - @a11y-checker/engine-axe@0.0.1
