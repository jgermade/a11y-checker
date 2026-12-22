# @a11y-checker/screen-reader

What a screen reader says for an element, or for a whole page. It models **NVDA in browse mode, with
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

## Reading a whole page

`readNvda()` gives what NVDA says when it reads from top to bottom, one line at a time,
with the element of each line:

```ts
import { readNvda } from '@a11y-checker/screen-reader';

readNvda(document).map((line) => line.speech);
// [ 'Shop, document',
//   'main landmark',
//   'heading, level 1, Prices',
//   'list with 2 items',
//   'bullet Tea',
//   'bullet link, Coffee',
//   'out of list',
//   'button, Buy' ]
```

Each line also has its `kinds` (`heading`, `link`, `landmark`…), the language of the
content (`lang`), `missingName`, and `unread` for frames of another origin, which cannot be
read. Tables say the row, the column and their headers when they change. Open shadow roots
and same-origin frames are read too. What is said on entering and leaving each element
follows NVDA's source, at its default settings.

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
on 2026-12-02, all 36 cases matched (for example "casilla de verificación, sin
marcar", "botón de menú, contraído, submenú", "conmutador, activado", "navegación
región", "Small, botón de opción, marcado, 1 de 2").

## Checked against real NVDA

The optional **NVDA** workflow (`.github/workflows/nvda.yml`, started by hand from the
Actions tab) runs once in English and once in Spanish (NVDA's `general.language`
setting, `NVDA_LANGUAGE=es` for the spec). It installs NVDA on a Windows runner with
[Guidepup](https://www.guidepup.dev/), reads the cases in `nvda/cases.ts` with NVDA
and Chrome, and compares what NVDA says with `announceNvda()`. Each job summary has the
table, and the `nvda-speech-en` and `nvda-speech-es` artifacts the raw results. The comparison ignores order,
punctuation and case: quick navigation says "Prices, heading, level 2" where reading
line by line says "heading level 2 Prices".

On 2026-12-02 (NVDA from Guidepup 0.40, Chrome on Windows Server 2022), **all 36
cases matched, in English and in Spanish**. Real NVDA led to these model fixes:
"menu button" for buttons with a menu popup, no "blank" for empty fields in browse
mode, "switch, on" for switches, the value of range inputs, alerts read as their
text, role first for dialogs, name first for progress bars, and images without a name
skipped (NVDA says nothing for `<img>` without alt). NVDA also reads the URL of a link
with no name ("link, blank number x").

On 2026-12-22, four whole passages (lists, tables, headings with links, block quotes and
regions) also matched `readNvda()` in both languages, in the same order.

Most cases are read line by line from a start marker; form fields, radio buttons and
tabs are reached with NVDA's own Tab, as a user tabbing (arrowing onto a field
switches NVDA to focus mode, where the arrows stop reading). Automating NVDA is not
fully reliable: a case NVDA cannot read is retried and, if it still fails, reported
as "not read", never failing the run.

To run it locally on Windows: `npx @guidepup/setup setup`, then
`npx @guidepup/setup install nvda` in this folder, build the SDK, and
`pnpm --filter @a11y-checker/screen-reader nvda`.

## Limits

- It is a model, not a recording. NVDA's wording changes between versions, languages and
  verbosity settings, and the order of the parts can differ.
- It does not model focus mode, live region announcements or the shortcuts of controls. Some
  lines are split differently: NVDA joins on one line the links and the text of a paragraph.
- Use it to see what is **missing** (a role, a name, a state). If it is missing here, it
  is missing for NVDA too.

## License

MIT.
