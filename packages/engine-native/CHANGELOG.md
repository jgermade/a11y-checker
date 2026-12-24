# @a11y-checker/engine-native

## 0.3.1

### Patch Changes

- 65432be: `aria-required-children` no longer reports a table for its `<caption>`.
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

- 58eace7: Three new ARIA rules, each consistent with all its W3C ACT test cases: `aria-required-attr` (4e8ab6), `aria-allowed-attr` (5c01ea) and `aria-valid-attr-value` (6a7281).
- 58eace7: Five new rules, each consistent with all its W3C ACT test cases: `heading-name` (ffd0e9), `autocomplete-valid` (73f2c2), `meta-viewport` (b4f0c3), `meta-refresh` (bc659a) and `meta-refresh-no-exception` (bisz58, AAA).
- 8b789ff: Nine new rules for the structures screen readers such as NVDA rely on, each consistent with all its W3C ACT test cases: `aria-required-parent` (ff89c9), `aria-required-children` (bc4a75), `menuitem-name` (m6b1q3), `svg-img-name` (7d6734), `object-alt` (8fc3b6), `presentation-role-conflict` (46ca7f, best practice), `nested-interactive` (307n5z), `th-has-data-cells` (d0f69e) and `frame-focusable-content` (akn7bn). The engine now has 32 rules and 558 consistent test cases.
- 58eace7: Three new rules, each consistent with all its W3C ACT test cases: `td-headers-attr` (a25f45), `color-contrast` (afw4f7) and `color-contrast-enhanced` (09o5cg, AAA).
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

- ec94e54: Add `@a11y-checker/engine-native`, a11y-checker's own engine. It has 12 rules that implement W3C ACT rules (image, button, link, form field and iframe names; page and element language; page title; aria-hidden focus; valid roles; label in name). All 204 official ACT test cases of these rules are consistent. It comes with an ACT test harness, an EARL report and a benchmark against axe-core and IBM Equal Access.

  The Playwright adapter, the CLI (`--engines native`) and the extension can run it. Core adds `createScopeFilter()` and `composedAncestors()`, which the IBM engine now uses.

- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
  - @a11y-checker/core@0.0.1
