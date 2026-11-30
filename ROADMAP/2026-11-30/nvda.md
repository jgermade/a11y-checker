# NVDA profile (plan, 2026-11-30)

The project owner's accessibility auditor uses the NVDA screen reader (with Chrome) as
its reference. Goal: **a11y-checker reports what NVDA needs**, so problems that an
NVDA audit would find show up before the audit.

The previous plan ([../2026-11-26/next-phase.md](../2026-11-26/next-phase.md)) still
applies: R1 (store betas) and R4–R5 are not affected. This plan adds phases N1–N4.

## Scope

| Phase | Scope |
|---|---|
| N1 | `profile: 'nvda'` in the config, the SDK, the CLI (`--profile nvda`), the test integrations and the extension. Reports only issues that affect screen reader users, including relevant best practices, and leaves out visual-only issues (contrast, target size, zoom). |
| N2 | "What NVDA announces": each node of an issue gets the phrase NVDA would speak for it in browse mode (NVDA + Chrome, English), computed from the accessibility tree. Shown in every reporter and in the extension. New package `@a11y-checker/screen-reader`. |
| N3 | New native rules (W3C ACT, consistent with all official test cases) for structures NVDA relies on: ARIA required context role (`ff89c9`), required owned elements (`bc4a75`), menuitem name (`m6b1q3`), SVG with explicit role name (`7d6734`), object name (`8fc3b6`), decorative elements not exposed (`46ca7f`), presentational children without focusable content (`307n5z`), header cells with data cells (`d0f69e`), iframe with negative tabindex and interactive content (`akn7bn`). |
| N4 | Optional: a workflow (manual trigger) that runs real NVDA on a Windows runner with Guidepup, reads fixture pages, and compares what NVDA says with the N2 predictions. |

## Design notes

- **Relevance.** An issue affects screen reader users when it maps to a WCAG criterion
  in the screen reader set (1.1.1, 1.3.1, 1.3.2, 2.4.x, 3.1.x, 4.1.x…), or, for best
  practices, when its rule category is non-visual (axe `cat.*` tags, native rule IDs).
  The list lives in `@a11y-checker/core`, so every engine and integration shares it.
- **Best practices.** Under the NVDA profile they are reported by default (landmarks
  and heading structure are best practices in axe, but they are how NVDA users
  navigate). An explicit `bestPractices: false` still wins.
- **Announcements are an approximation.** They model NVDA's browse mode in Chrome at
  default verbosity. N4 measures the gap against real NVDA.
- **Environment.** NVDA runs only on Windows, so N1–N3 never need it. N4 is the only
  part that does, and it is opt-in.

## Risks

- NVDA's wording changes between versions and depends on the language and verbosity
  settings of the auditor. The announcement is a guide, not a transcript.
- Real NVDA in CI (N4) is slow and can be flaky (focus, timing). It is never part of
  the regular build.

```mermaid
gantt
    title NVDA profile
    dateFormat YYYY-MM-DD
    excludes weekends
    section N1 Profile
    Relevance data + config option        :n1a, 2026-11-30, 1d
    CLI, integrations, extension toggle   :n1b, after n1a, 1d
    section N2 Announcements
    screen-reader package (NVDA model)    :n2a, after n1a, 3d
    Runner hook + reporters + extension   :n2b, after n2a, 2d
    section N3 Rules
    ARIA context and owned elements       :n3a, after n2b, 3d
    Names, decorative, presentational     :n3b, after n3a, 2d
    Tables and iframes                    :n3c, after n3b, 2d
    section N4 Real NVDA (optional)
    Windows workflow with Guidepup        :n4a, after n2b, 2d
    Compare speech vs predictions         :n4b, after n4a, 2d
```
