# NVDA page reader (plan, 2026-12-22)

The project owner asked for "the functionality of NVDA" in a11y-checker: as text in the
extension and, if possible, with a synthetic voice.

The [NVDA plan of 2026-11-30](../2026-11-30/nvda.md) gave every **failing** element what
NVDA announces for it. This plan adds what NVDA says for the **whole page**, so that a
developer can go through a page as an NVDA user does, without installing NVDA. The rest
of the earlier plans still applies.

## Scope

| Phase | Scope |
|---|---|
| V1 | `readNvda()` in `@a11y-checker/screen-reader`: the lines NVDA says in browse mode from top to bottom, with the element of each one. It covers entering and leaving lists, tables and other containers, table coordinates and headers, headings and links with their content, shadow DOM and same-origin frames, in English and Spanish. |
| V2 | A **Screen reader** view in the extension's panel: the lines as text, filters like NVDA's Elements List, Highlight and Inspect for each line. |
| V3 | Voice: listen, pause, stop, previous and next line, voice and speed; the page follows the voice. |
| V4 | Cases in the NVDA workflow that compare whole passages with real NVDA. |

## Design notes

- **The rules come from NVDA's source**, at its default settings: what is a container, a
  marker or layout (`getPresentationCategory`), and what is said on entering and leaving
  (`getControlFieldSpeech`).
- **The voice is the system's** (Web Speech API), not NVDA's own eSpeak NG. eSpeak NG is
  GPL-3.0 and this project is MIT, and it would add megabytes to the extension. NVDA on
  Windows also uses the system's voices by default (OneCore).
- **Only voices that run in the computer are used.** The other ones send the text of the
  page to a server, and the extension promises that nothing leaves the browser.
- **No new permission** is needed.

## Out of scope

- Focus mode, live regions and typing in fields.
- The content of cross-origin frames: the panel says which frames were not read.

## Risks

- It is a model. V4 measures the distance to real NVDA.
- A computer can have no voice for the language, or no sound output. The panel says so,
  and the text is always there.

```mermaid
gantt
    title NVDA page reader
    dateFormat YYYY-MM-DD
    section Text
    readNvda()                         :v1, 2026-12-22, 1d
    Screen reader view in the panel    :v2, after v1, 1d
    section Voice
    Player, voices and speed           :v3, after v2, 1d
    section Real NVDA
    Passages in the NVDA workflow      :v4, after v3, 1d
```
