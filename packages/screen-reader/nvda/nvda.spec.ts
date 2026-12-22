// Runs real NVDA (Windows only) on each case and compares its speech with
// announceNvda(). Started by the NVDA workflow (.github/workflows/nvda.yml):
// `pnpm --filter @a11y-checker/screen-reader nvda`. Differences are reported, not
// failed: they are input to improve the model.
//
// NVDA_LANGUAGE=es runs NVDA in Spanish and predicts with { language: 'es' }.
import { nvdaTest as test } from '@guidepup/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CASES } from './cases.js';
import { compareSpeech } from './compare.js';

// The SDK bundle of this checkout (it includes announceNvda). Build it first.
const SDK_BUNDLE = fileURLToPath(new URL('../../sdk/dist/a11y-checker.iife.js', import.meta.url));
const LANGUAGE = process.env.NVDA_LANGUAGE === 'es' ? 'es' : 'en';
const RESULTS = new URL(`./results/${LANGUAGE}/`, import.meta.url);
const START = 'Start of case';
const END = 'End of case';

// NVDA's interface language, written to the nvda.ini of the Guidepup session.
test.use({
  nvdaStartOptions: { capture: 'initial', settings: { general: { language: LANGUAGE } } },
});

type Page = Parameters<Parameters<typeof test>[2]>[0]['page'];
type Nvda = Parameters<Parameters<typeof test>[2]>[0]['nvda'];

const isLost = (log: string[]) =>
  log.some((phrase) =>
    /expanded list|address and search bar|tab search|lista.*expandid|barra de direcciones/i.test(
      phrase,
    ),
  );

/**
 * Reads the case with NVDA and returns what it said in between the markers, or `null`
 * when NVDA could not read it.
 *
 * - `line`: from the start link, line by line (down arrow) up to the end marker. When
 *   NVDA reaches the end marker without saying anything, that silence is the result
 *   (NVDA skips the element). NVDA sometimes starts in Chrome's toolbar ("Tab
 *   Search"); then the end marker is never reached, and the read is tried again.
 * - `focus`: NVDA presses Tab from the start link, and the result is what NVDA
 *   announces for the new focus, as when a user tabs to the element. Arrowing onto a
 *   form field switches NVDA to focus mode, where the arrows stop reading. (Guidepup
 *   only captures speech that follows its own commands, so a focus moved by Playwright
 *   records nothing.)
 */
async function readCase(
  page: Page,
  nvda: Nvda,
  speechCase: (typeof CASES)[number],
): Promise<string[] | null> {
  const move = speechCase.move ?? 'line';
  let log: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    // A focused field from an earlier attempt would take navigateToWebContent()'s
    // Ctrl+Home (it moved a range input to its minimum).
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    await nvda.navigateToWebContent();
    // Put the system focus on the start link, so NVDA reads the page in browse mode.
    await page.locator('#start').focus();
    await page.waitForTimeout(500);
    await nvda.clearSpokenPhraseLog();
    const caseSpeech = async () =>
      (await nvda.spokenPhraseLog()).filter(
        (phrase) => phrase.trim() !== '' && !phrase.includes(START) && !phrase.includes(END),
      );
    if (move === 'focus') {
      // capture: true keeps every phrase: NVDA announces the group first ("Size,
      // grouping") and then the element ("radio button, checked, Small").
      await nvda.perform(nvda.keyboardCommands.readNextFocusableItem, { capture: true });
      await page.waitForTimeout(1000);
      log = await caseSpeech();
      // Tab must have reached the case's element (or the one in `focus`).
      const target = speechCase.focus ?? speechCase.selector;
      const reached = await page.evaluate(
        (selector) => document.activeElement?.matches(selector) ?? false,
        target,
      );
      if (!reached) continue;
      if (log.length > 0 && !isLost(log)) return log;
      continue;
    }
    let reachedEnd = false;
    for (let step = 0; step < 12; step++) {
      await nvda.next();
      if ((await nvda.lastSpokenPhrase()).includes(END)) {
        reachedEnd = true;
        break;
      }
    }
    log = await caseSpeech();
    if (reachedEnd && !isLost(log)) return log;
  }
  // Fail, so Playwright retries the case in a fresh browser (which usually works).
  // The last retry reports the case as not read instead of failing the run.
  if (test.info().retry < test.info().project.retries) {
    throw new Error(`NVDA did not read the page; it said: ${log.join(' / ')}`);
  }
  return null;
}

for (const speechCase of CASES) {
  test(speechCase.id, async ({ page, nvda }) => {
    await page.setContent(
      `<!doctype html><html lang="en"><head><title>${speechCase.id}</title></head>` +
        // The start marker is a link: without anything focusable before the case,
        // NVDA starts in Chrome's address bar instead of the page.
        // The end marker is a link too: navigateToWebContent() clicks the middle of
        // the body and presses Tab, which leaves the page for Chrome's toolbar ("Tab
        // Search") when nothing focusable follows the click.
        // An empty block first, so that the click of navigateToWebContent() (in the
        // middle of the body) lands on it, not on the case (it opened a <details>).
        `<body><div style="height: 3000px"></div>` +
        `<p><a id="start" href="#start">${START}</a></p>${speechCase.html}` +
        `<p><a id="end" href="#end">${END}</a></p></body></html>`,
    );
    await page.addScriptTag({ path: SDK_BUNDLE });
    const predicted = await page.evaluate(
      ({ selector, language, reading }) => {
        const api = (
          globalThis as unknown as {
            A11yChecker: {
              announceNvda(
                element: Element,
                options: { language: string },
              ): { speech: string } | null;
              readNvda(element: Element, options: { language: string }): { speech: string }[];
            };
          }
        ).A11yChecker;
        const element = document.querySelector(selector);
        if (!element) return '';
        if (reading) {
          const lines = api.readNvda(element, { language }).map((line) => line.speech);
          return lines.filter(Boolean).join(', ');
        }
        return api.announceNvda(element, { language })?.speech ?? '';
      },
      {
        selector: speechCase.selector,
        language: LANGUAGE,
        reading: speechCase.reading ?? false,
      },
    );

    const log = await readCase(page, nvda, speechCase);
    const comparison = log
      ? compareSpeech(predicted, log)
      : { match: false, missing: [], spoken: '', notRead: true };
    // Close anything a case may have opened (a select's list), so it does not leak
    // into the next case.
    await page.keyboard.press('Escape');

    await mkdir(RESULTS, { recursive: true });
    await writeFile(
      new URL(`${speechCase.id}.json`, RESULTS),
      JSON.stringify(
        { id: speechCase.id, language: LANGUAGE, html: speechCase.html, predicted, ...comparison },
        null,
        2,
      ),
    );
  });
}
