// Runs real NVDA (Windows only) on each case and compares its speech with
// announceNvda(). Started by the NVDA workflow (.github/workflows/nvda.yml):
// `pnpm --filter @a11y-checker/screen-reader nvda`. Differences are reported, not
// failed: they are input to improve the model.
import { nvdaTest as test } from '@guidepup/playwright';
import { expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CASES } from './cases.js';
import { compareSpeech } from './compare.js';

// The SDK bundle of this checkout (it includes announceNvda). Build it first.
const SDK_BUNDLE = fileURLToPath(new URL('../../sdk/dist/a11y-checker.iife.js', import.meta.url));
const RESULTS = new URL('./results/', import.meta.url);
const START = 'Start of case';
const END = 'End of case';

type Page = Parameters<Parameters<typeof test>[2]>[0]['page'];
type Nvda = Parameters<Parameters<typeof test>[2]>[0]['nvda'];

/**
 * Reads the case with NVDA from the start link and returns what it said in between
 * the markers. NVDA sometimes starts in Chrome's address bar ("expanded list"); then
 * the end marker is never reached, and the read is tried again.
 */
async function readCase(page: Page, nvda: Nvda, move: 'line' | 'single'): Promise<string[]> {
  let log: string[] = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    await nvda.navigateToWebContent();
    // Put the system focus on the start link, so NVDA reads the page in browse mode.
    await page.locator('#start').focus();
    await nvda.clearSpokenPhraseLog();
    const caseSpeech = async () =>
      (await nvda.spokenPhraseLog()).filter(
        (phrase) => phrase.trim() !== '' && !phrase.includes(START) && !phrase.includes(END),
      );
    let reachedEnd = false;
    for (let step = 0; step < (move === 'single' ? 3 : 12); step++) {
      await nvda.next();
      if ((await nvda.lastSpokenPhrase()).includes(END)) {
        reachedEnd = true;
        break;
      }
      // A form field is read as one line: stop as soon as NVDA said something.
      if (move === 'single' && (await caseSpeech()).length > 0) break;
    }
    log = await caseSpeech();
    const lost = log.some((phrase) => /expanded list|address and search bar/i.test(phrase));
    if ((reachedEnd || move === 'single') && !lost && log.length > 0) return log;
  }
  // Fail, so Playwright retries the case in a fresh browser (which has always worked).
  throw new Error(`NVDA did not read the page; it said: ${log.join(' / ')}`);
}

for (const speechCase of CASES) {
  test(speechCase.id, async ({ page, nvda }) => {
    await page.setContent(
      `<!doctype html><html lang="en"><head><title>${speechCase.id}</title></head>` +
        // The start marker is a link: without anything focusable before the case,
        // NVDA starts in Chrome's address bar instead of the page.
        `<body><p><a id="start" href="#start">${START}</a></p>${speechCase.html}<p>${END}</p></body></html>`,
    );
    await page.addScriptTag({ path: SDK_BUNDLE });
    const predicted = await page.evaluate((selector) => {
      const api = (
        globalThis as unknown as {
          A11yChecker: { announceNvda(element: Element): { speech: string } | null };
        }
      ).A11yChecker;
      const element = document.querySelector(selector);
      return element ? (api.announceNvda(element)?.speech ?? '') : '';
    }, speechCase.selector);

    const log = await readCase(page, nvda, speechCase.move ?? 'line');
    const comparison = compareSpeech(predicted, log);
    // Close anything a case may have opened (a select's list), so it does not leak
    // into the next case.
    await page.keyboard.press('Escape');

    await mkdir(RESULTS, { recursive: true });
    await writeFile(
      new URL(`${speechCase.id}.json`, RESULTS),
      JSON.stringify(
        { id: speechCase.id, html: speechCase.html, predicted, ...comparison },
        null,
        2,
      ),
    );
    // Only an empty log is an error: it means NVDA did not read the page.
    expect(log.length, 'NVDA said nothing between the start and end markers').toBeGreaterThan(0);
  });
}
