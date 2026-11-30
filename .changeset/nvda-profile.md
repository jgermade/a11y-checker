---
'@a11y-checker/core': minor
'@a11y-checker/screen-reader': minor
'@a11y-checker/sdk': minor
'@a11y-checker/cli': minor
'@a11y-checker/extension': minor
---

New `nvda` profile (`profile: 'nvda'`, `--profile nvda` in the CLI, a Profile selector in the extension). It reports only the issues that affect NVDA and other screen reader users, turns on non-visual best practices, and adds to every failing node what NVDA announces for it (`IssueNode.screenReader`), shown in every reporter. The new `@a11y-checker/screen-reader` package computes the announcement (`announceNvda()`).
