# @a11y-checker/core

## 0.3.1

No changes in this release.

## 0.3.0

No changes in this release.

## 0.2.5

No changes in this release.

## 0.2.4

### Patch Changes

- Maintenance release.

## 0.2.3

No changes in this release.

## 0.2.2

### Patch Changes

- Maintenance release.

## 0.2.1

### Patch Changes

- 8b789ff: New `nvda` profile (`profile: 'nvda'`, `--profile nvda` in the CLI, a Profile selector in the extension). It reports only the issues that affect NVDA and other screen reader users, turns on non-visual best practices, and adds to every failing node what NVDA announces for it (`IssueNode.screenReader`), shown in every reporter. The new `@a11y-checker/screen-reader` package computes the announcement (`announceNvda()`).
- 8b789ff: NVDA announcements in Spanish: `nvdaLanguage: 'es'` (CLI: `--nvda-language es`, extension: "NVDA language" selector) uses NVDA's own Spanish wording, from its official translation. `announceNvda(element, { language: 'es' })` in `@a11y-checker/screen-reader`; announcements now carry their `language`. Also fixes the singular in English counts ("list with 1 item").

## 0.2.0

### Minor Changes

- Maintenance release.

## 0.0.2

### Patch Changes

- Maintenance release.

## 0.0.1

### Patch Changes

- ec94e54: Add the IBM Equal Access engine (`@a11y-checker/engine-ibm`) and merge duplicate issues across engines (`dedupe`, on by default). Merged issues list `relatedRules`, and each merged node lists the `engines` that reported it. New `getNodeTarget()` and `resolveTarget()` helpers. Reporters show related rules and engines. In the extension, engines can be chosen in the settings, and results can be filtered by engine.
- ec94e54: First release. The core provides the result model, config, runner and WCAG data. The axe-core engine provider is included. The SDK provides `check()`, `createChecker()`, an injectable IIFE bundle, and JSON, SARIF and HTML reporters. The browser extension (Chrome and Firefox) adds a DevTools panel to check pages, highlight and inspect elements, and export reports.
- ec94e54: Add `@a11y-checker/engine-native`, a11y-checker's own engine. It has 12 rules that implement W3C ACT rules (image, button, link, form field and iframe names; page and element language; page title; aria-hidden focus; valid roles; label in name). All 204 official ACT test cases of these rules are consistent. It comes with an ACT test harness, an EARL report and a benchmark against axe-core and IBM Equal Access.

  The Playwright adapter, the CLI (`--engines native`) and the extension can run it. Core adds `createScopeFilter()` and `composedAncestors()`, which the IBM engine now uses.
