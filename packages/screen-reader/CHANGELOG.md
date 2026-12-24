# @a11y-checker/screen-reader

## 0.3.1

### Patch Changes

- Updated dependencies [65432be]
  - @a11y-checker/engine-native@0.3.1
  - @a11y-checker/core@0.3.1

## 0.3.0

### Minor Changes

- 56317ce: `readNvda(document)`: what NVDA says when it reads a whole page from top to bottom, line by line, in English or Spanish. The extension has a new Screen reader view that lists those lines, filters them by kind (headings, landmarks, links, elements without a name…), highlights each one in the page, and reads them aloud with a voice of the system. `announceNvda()` has a new `maxLength` option.

### Patch Changes

- @a11y-checker/core@0.3.0
  - @a11y-checker/engine-native@0.3.0

## 0.2.5

### Patch Changes

- @a11y-checker/core@0.2.5
  - @a11y-checker/engine-native@0.2.5

## 0.2.4

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.4
  - @a11y-checker/engine-native@0.2.4

## 0.2.3

### Patch Changes

- @a11y-checker/core@0.2.3
  - @a11y-checker/engine-native@0.2.3

## 0.2.2

### Patch Changes

- Maintenance release.
- Updated dependencies
  - @a11y-checker/core@0.2.2
  - @a11y-checker/engine-native@0.2.2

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
