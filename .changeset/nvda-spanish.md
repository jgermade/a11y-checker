---
'@a11y-checker/core': minor
'@a11y-checker/screen-reader': minor
'@a11y-checker/cli': minor
'@a11y-checker/extension': minor
---

NVDA announcements in Spanish: `nvdaLanguage: 'es'` (CLI: `--nvda-language es`, extension: "NVDA language" selector) uses NVDA's own Spanish wording, from its official translation. `announceNvda(element, { language: 'es' })` in `@a11y-checker/screen-reader`; announcements now carry their `language`. Also fixes the singular in English counts ("list with 1 item").
