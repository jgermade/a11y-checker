# @a11y-checker/engine-ibm

## 0.3.1

### Patch Changes

- @a11y-checker/core@0.3.1

## 0.3.0

### Patch Changes

- @a11y-checker/core@0.3.0

## 0.2.5

### Patch Changes

- @a11y-checker/core@0.2.5

## 0.2.4

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.4

## 0.2.3

### Patch Changes

- @a11y-checker/core@0.2.3

## 0.2.2

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [8b789ff]
- Updated dependencies [8b789ff]
  - @a11y-checker/core@0.2.1

## 0.2.0

### Minor Changes

- Maintenance release.

### Patch Changes

- Updated dependencies
  - @a11y-checker/core@0.2.0

## 0.0.2

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.0.2

## 0.0.1

### Patch Changes

- ec94e54: Add the IBM Equal Access engine (`@a11y-checker/engine-ibm`) and merge duplicate issues across engines (`dedupe`, on by default). Merged issues list `relatedRules`, and each merged node lists the `engines` that reported it. New `getNodeTarget()` and `resolveTarget()` helpers. Reporters show related rules and engines. In the extension, engines can be chosen in the settings, and results can be filtered by engine.
- ec94e54: Add `@a11y-checker/engine-native`, a11y-checker's own engine. It has 12 rules that implement W3C ACT rules (image, button, link, form field and iframe names; page and element language; page title; aria-hidden focus; valid roles; label in name). All 204 official ACT test cases of these rules are consistent. It comes with an ACT test harness, an EARL report and a benchmark against axe-core and IBM Equal Access.

  The Playwright adapter, the CLI (`--engines native`) and the extension can run it. Core adds `createScopeFilter()` and `composedAncestors()`, which the IBM engine now uses.

- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
  - @a11y-checker/core@0.0.1
