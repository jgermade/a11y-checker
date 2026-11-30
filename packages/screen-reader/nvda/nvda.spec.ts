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

for (const speechCase of CASES) {
  test(speechCase.id, async ({ page, nvda }) => {
    await page.setContent(
      `<!doctype html><html lang="en"><head><title>${speechCase.id}</title></head>` +
        // The start marker is a link: without anything focusable before the case,
        // NVDA starts in Chrome's address bar instead of the page.
        `<body><p><a href="#start">${START}</a></p>${speechCase.html}<p>${END}</p></body></html>`,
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

    await nvda.navigateToWebContent();
    await nvda.clearSpokenPhraseLog();
    if (speechCase.move === 'formField') {
      await nvda.perform(nvda.keyboardCommands.moveToNextFormField);
    } else {
      for (let step = 0; step < 20; step++) {
        await nvda.next();
        if ((await nvda.lastSpokenPhrase()).includes(END)) break;
      }
    }
    const log = (await nvda.spokenPhraseLog()).filter(
      (phrase) => !phrase.includes(START) && !phrase.includes(END),
    );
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
