# @a11y-checker/screen-reader

What a screen reader announces for an element. It models **NVDA in browse mode, with
Chrome, in English, at default verbosity**, from the accessibility tree: role, name,
states, value and description.

It powers the `nvda` profile of a11y-checker (`check({ profile: 'nvda' })`), which adds
the announcement to every failing node of a report.

```ts
import { announceNvda } from '@a11y-checker/screen-reader';

announceNvda(document.querySelector('h2'));
// { reader: 'nvda', role: 'heading', name: 'Prices',
//   speech: 'heading, level 2, Prices', silent: false, missingName: false }

announceNvda(document.querySelector('button.icon-only'));
// { …, speech: 'button', missingName: true }   → NVDA says only "button"

announceNvda(document.querySelector('img[alt=""]'));
// { …, speech: '', silent: true }               → NVDA skips it
```

Examples of the speech it produces:

| HTML                                                    | Speech                                 |
| ------------------------------------------------------- | -------------------------------------- |
| `<a href="/">Home</a>`                                  | `link, Home`                           |
| `<button aria-pressed="true">Bold</button>`             | `toggle button, pressed, Bold`         |
| `<input type="checkbox"> I agree` (in a label)          | `check box, not checked, I agree`      |
| `<input required aria-invalid="true">` labelled "Email" | `edit, required, invalid entry, Email` |
| `<nav aria-label="Main menu">`                          | `Main menu, navigation landmark`       |
| `<ul>` with 2 visible items                             | `list with 2 items`                    |

## Spanish

`announceNvda(element, { language: 'es' })` uses NVDA's Spanish wording, taken from
NVDA's official Spanish translation (`source/locale/es/LC_MESSAGES/nvda.po` in
[nvaccess/nvda](https://github.com/nvaccess/nvda)). In a check, pass
`nvdaLanguage: 'es'` (CLI: `--nvda-language es`).

| HTML                                            | English                                 | Spanish                                        |
| ----------------------------------------------- | --------------------------------------- | ---------------------------------------------- |
| `<a href="/">Inicio</a>`                        | `link, Inicio`                          | `enlace, Inicio`                               |
| `<button>` with only an icon                    | `button`                                | `botón`                                        |
| `<h2>Precios</h2>`                              | `heading, level 2, Precios`             | `encabezado, nivel 2, Precios`                 |
| `<input type="checkbox">` labelled "Acepto"     | `check box, not checked, Acepto`        | `casilla de verificación, sin marcar, Acepto`  |
| `<input required aria-invalid="true">` "Correo" | `edit, required, invalid entry, Correo` | `edición, requerido, entrada inválida, Correo` |
| `<button aria-pressed="true">Negrita</button>`  | `toggle button, pressed, Negrita`       | `botón conmutador, pulsado, Negrita`           |
| `<nav aria-label="Menú principal">`             | `Menú principal, navigation landmark`   | `Menú principal, navegación región`            |
| `<ul>` with 2 items                             | `list with 2 items`                     | `lista con 2 elementos`                        |
| `<table>` with 2 rows and 2 columns             | `table with 2 rows and 2 columns`       | `tabla con 2 filas y 2 columnas`               |

The few role labels that the catalog does not have (such as `option`, `meter` or
`timer`) are marked in `src/labels.ts`. The NVDA workflow also runs NVDA in Spanish:
on 2026-12-01, all 27 cases that NVDA read matched (for example "casilla de
verificación, sin marcar", "botón de menú, contraído, submenú", "conmutador,
activado", "navegación región").

## Checked against real NVDA

The optional **NVDA** workflow (`.github/workflows/nvda.yml`, started by hand from the
Actions tab) runs once in English and once in Spanish (NVDA's `general.language`
setting, `NVDA_LANGUAGE=es` for the spec). It installs NVDA on a Windows runner with
[Guidepup](https://www.guidepup.dev/), reads the cases in `nvda/cases.ts` with NVDA
and Chrome, and compares what NVDA says with `announceNvda()`. Each job summary has the
table, and the `nvda-speech-en` and `nvda-speech-es` artifacts the raw results. The comparison ignores order,
punctuation and case: quick navigation says "Prices, heading, level 2" where reading
line by line says "heading level 2 Prices".

On 2026-12-01 (NVDA from Guidepup 0.40, Chrome on Windows Server 2022), with 36
cases, **every case NVDA read matched**: 28 of 28 in English and 27 of 27 in
Spanish. Real NVDA led to these model fixes: "menu button" for buttons with a menu
popup, no "blank" for empty fields in browse mode, "switch, on" for switches, the
value of range inputs, alerts read as their text, role first for dialogs and name
first for progress bars. NVDA also reads the URL of a link with no name ("link, blank
number x").

Automating NVDA is not fully reliable: cases that NVDA cannot read (it ends up outside
the page, or on a form field in focus mode) are reported as "not read" and never fail
the run. In the last run these were the text fields, the select, the slider, the
tabs, the search landmark with a field, and the image without alt.

To run it locally on Windows: `npx @guidepup/setup setup`, then
`npx @guidepup/setup install nvda` in this folder, build the SDK, and
`pnpm --filter @a11y-checker/screen-reader nvda`.

## Limits

- It is a model, not a recording. NVDA's wording changes between versions, languages and
  verbosity settings, and the order of the parts can differ.
- It describes one element, as when NVDA moves to it. It does not model reading a whole
  page, focus mode, or live region announcements.
- Use it to see what is **missing** (a role, a name, a state). If it is missing here, it
  is missing for NVDA too.

## License

MIT.
