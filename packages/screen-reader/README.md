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

| HTML                                                    | Speech                                        |
| ------------------------------------------------------- | --------------------------------------------- |
| `<a href="/">Home</a>`                                  | `link, Home`                                  |
| `<button aria-pressed="true">Bold</button>`             | `toggle button, pressed, Bold`                |
| `<input type="checkbox"> I agree` (in a label)          | `check box, not checked, I agree`             |
| `<input required aria-invalid="true">` labelled "Email" | `edit, required, invalid entry, Email, blank` |
| `<nav aria-label="Main menu">`                          | `Main menu, navigation landmark`              |
| `<ul>` with 2 visible items                             | `list with 2 items`                           |

## Limits

- It is a model, not a recording. NVDA's wording changes between versions, languages and
  verbosity settings, and the order of the parts can differ.
- It describes one element, as when NVDA moves to it. It does not model reading a whole
  page, focus mode, or live region announcements.
- Use it to see what is **missing** (a role, a name, a state). If it is missing here, it
  is missing for NVDA too.

## License

MIT.
