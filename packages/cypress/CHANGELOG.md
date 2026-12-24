# @a11y-checker/cypress

## 0.3.1

### Patch Changes

- @a11y-checker/core@0.3.1
  - @a11y-checker/sdk@0.3.1

## 0.3.0

### Patch Changes

- Updated dependencies [56317ce]
  - @a11y-checker/sdk@0.3.0
  - @a11y-checker/core@0.3.0

## 0.2.5

### Patch Changes

- @a11y-checker/core@0.2.5
  - @a11y-checker/sdk@0.2.5

## 0.2.4

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.4
  - @a11y-checker/sdk@0.2.4

## 0.2.3

### Patch Changes

- @a11y-checker/core@0.2.3
  - @a11y-checker/sdk@0.2.3

## 0.2.2

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.2
  - @a11y-checker/sdk@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [8b789ff]
- Updated dependencies [8b789ff]
  - @a11y-checker/core@0.2.1
  - @a11y-checker/sdk@0.2.1

## 0.2.0

### Minor Changes

- Maintenance release.

### Patch Changes

- Updated dependencies
  - @a11y-checker/core@0.2.0
  - @a11y-checker/sdk@0.2.0

## 0.0.2

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.0.2
  - @a11y-checker/sdk@0.0.2

## 0.0.1

### Patch Changes

- ec94e54: E2E integrations:

  - `@a11y-checker/matchers`: `toBeAccessible()` and `toHaveNoViolations()` for Vitest and Jest.
  - `@a11y-checker/playwright`: `checkA11y(page | locator)` and the `toBeAccessible()` matcher, with reports attached to the test.
  - `@a11y-checker/cypress`: `cy.checkA11y()`.
  - `@a11y-checker/cli`: the `a11y-checker` command, with text, JSON, SARIF and HTML output and exit codes for CI.
  - SDK: `check({ element })` checks a single element. New `toText()`, `formatIssues()` and `violationsAtLeast()` reporters. The browser bundle exports `createAxeEngine` and `toText`.

- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
- Updated dependencies [ec94e54]
  - @a11y-checker/sdk@0.0.1
  - @a11y-checker/core@0.0.1
