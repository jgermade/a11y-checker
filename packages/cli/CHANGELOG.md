# @a11y-checker/cli

## 0.3.1

### Patch Changes

- Updated dependencies [65432be]
  - @a11y-checker/engine-native@0.3.1
  - @a11y-checker/core@0.3.1
  - @a11y-checker/engine-ibm@0.3.1
  - @a11y-checker/playwright@0.3.1
  - @a11y-checker/sdk@0.3.1

## 0.3.0

### Patch Changes

- Updated dependencies [56317ce]
  - @a11y-checker/sdk@0.3.0
  - @a11y-checker/playwright@0.3.0
  - @a11y-checker/core@0.3.0
  - @a11y-checker/engine-ibm@0.3.0
  - @a11y-checker/engine-native@0.3.0

## 0.2.5

### Patch Changes

- @a11y-checker/core@0.2.5
  - @a11y-checker/engine-ibm@0.2.5
  - @a11y-checker/engine-native@0.2.5
  - @a11y-checker/playwright@0.2.5
  - @a11y-checker/sdk@0.2.5

## 0.2.4

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.4
  - @a11y-checker/engine-ibm@0.2.4
  - @a11y-checker/engine-native@0.2.4
  - @a11y-checker/playwright@0.2.4
  - @a11y-checker/sdk@0.2.4

## 0.2.3

### Patch Changes

- @a11y-checker/core@0.2.3
  - @a11y-checker/engine-ibm@0.2.3
  - @a11y-checker/engine-native@0.2.3
  - @a11y-checker/playwright@0.2.3
  - @a11y-checker/sdk@0.2.3

## 0.2.2

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.2
  - @a11y-checker/engine-ibm@0.2.2
  - @a11y-checker/engine-native@0.2.2
  - @a11y-checker/playwright@0.2.2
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
  - @a11y-checker/playwright@0.2.1

## 0.2.0

### Minor Changes

- Maintenance release.

### Patch Changes

- Updated dependencies
  - @a11y-checker/core@0.2.0
  - @a11y-checker/engine-ibm@0.2.0
  - @a11y-checker/engine-native@0.2.0
  - @a11y-checker/playwright@0.2.0
  - @a11y-checker/sdk@0.2.0

## 0.0.2

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.0.2
  - @a11y-checker/engine-ibm@0.0.2
  - @a11y-checker/engine-native@0.0.2
  - @a11y-checker/playwright@0.0.2
  - @a11y-checker/sdk@0.0.2

## 0.0.1

### Patch Changes

- ec94e54: E2E integrations:

  - `@a11y-checker/matchers`: `toBeAccessible()` and `toHaveNoViolations()` for Vitest and Jest.
  - `@a11y-checker/playwright`: `checkA11y(page | locator)` and the `toBeAccessible()` matcher, with reports attached to the test.
  - `@a11y-checker/cypress`: `cy.checkA11y()`.
  - `@a11y-checker/cli`: the `a11y-checker` command, with text, JSON, SARIF and HTML output and exit codes for CI.
  - SDK: `check({ element })` checks a single element. New `toText()`, `formatIssues()` and `violationsAtLeast()` reporters. The browser bundle exports `createAxeEngine` and `toText`.

- ec94e54: Add `@a11y-checker/engine-native`, a11y-checker's own engine. It has 12 rules that implement W3C ACT rules (image, button, link, form field and iframe names; page and element language; page title; aria-hidden focus; valid roles; label in name). All 204 official ACT test cases of these rules are consistent. It comes with an ACT test harness, an EARL report and a benchmark against axe-core and IBM Equal Access.

  The Playwright adapter, the CLI (`--engines native`) and the extension can run it. Core adds `createScopeFilter()` and `composedAncestors()`, which the IBM engine now uses.

- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
  - @a11y-checker/sdk@0.0.1
  - @a11y-checker/playwright@0.0.1
  - @a11y-checker/core@0.0.1
  - @a11y-checker/engine-ibm@0.0.1
  - @a11y-checker/engine-native@0.0.1
