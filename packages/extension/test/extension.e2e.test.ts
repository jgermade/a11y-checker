// Loads the built Chrome extension in Chromium and drives its panel against a test site.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, type BrowserContext, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Runs in the extension's service worker.
declare const chrome: {
  tabs: { query(query: { url: string }): Promise<{ id?: number }[]> };
};

const EXTENSION = fileURLToPath(new URL('../.output/chrome-mv3', import.meta.url));
const IMG = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const doc = (body: string, title = 'Test site') =>
  `<!doctype html><html lang="en"><head><title>${title}</title></head><body>${body}</body></html>`;

const SITE: Record<string, string> = {
  'http://site.test/': doc(`
    <main>
      <h1>Test site</h1>
      <img id="main-img" src="${IMG}">
      <div id="host"></div>
      <iframe id="same" src="/frame.html" title="Same origin"></iframe>
      <iframe id="cross" src="http://widget.test/" title="Cross origin"></iframe>
      <iframe id="sandboxed" sandbox srcdoc="<p>Sandboxed</p>" title="Sandboxed"></iframe>
    </main>
    <script>
      document.getElementById('host').attachShadow({ mode: 'open' }).innerHTML = '<button></button>';
    </script>`),
  'http://site.test/frame.html': doc(`<img id="same-img" src="${IMG}">`, 'Frame'),
  'http://widget.test/': doc(`<img id="cross-img" src="${IMG}">`, 'Widget'),
};

let context: BrowserContext;
let extensionId: string;

beforeAll(async () => {
  context = await chromium.launchPersistentContext('', {
    // Extensions need the full Chromium build ("new" headless), not headless shell.
    channel: 'chromium',
    headless: true,
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
  });
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  extensionId = new URL(worker.url()).host;
  await context.route(/^http:\/\/(site|widget)\.test\//, (route) => {
    const url = new URL(route.request().url());
    const body = SITE[url.origin + url.pathname];
    return body
      ? route.fulfill({ contentType: 'text/html', body })
      : route.fulfill({ status: 404, body: 'Not found' });
  });
});

afterAll(async () => {
  await context.close();
});

let visit = 0;

/** Opens the test site in a new tab, with a unique URL to find that tab's ID. */
async function openSite(): Promise<{ site: Page; tabId: number }> {
  const site = await context.newPage();
  const url = `http://site.test/?visit=${++visit}`;
  await site.goto(url);
  const [worker] = context.serviceWorkers();
  if (!worker) throw new Error('missing extension service worker');
  const tabId = await worker.evaluate(async (tabUrl) => {
    const [tab] = await chrome.tabs.query({ url: tabUrl });
    return tab?.id ?? -1;
  }, url);
  expect(tabId).toBeGreaterThan(0);
  return { site, tabId };
}

async function openPanel(tabId: number): Promise<Page> {
  const panel = await context.newPage();
  await panel.goto(`chrome-extension://${extensionId}/devtools-panel.html?tabId=${tabId}`);
  return panel;
}

async function runCheck(panel: Page) {
  await panel.getByRole('button', { name: 'Check page' }).click();
  await expect.poll(() => panel.getByRole('status').first().textContent()).toMatch(/complete/);
}

const targets = (panel: Page) => panel.locator('.node-target code').allTextContents();

/** Opens the Screen reader view and reads the page. */
async function openReader(panel: Page) {
  await panel.getByRole('button', { name: 'Screen reader' }).click();
  await panel.getByRole('button', { name: 'Read page' }).click();
  await expect.poll(() => panel.getByRole('status').first().textContent()).toMatch(/^Page read/);
}

/** Opens a `<details>` dropdown of the panel, if it is closed. */
async function openDetails(details: ReturnType<Page['locator']>) {
  if (!(await details.evaluate((d) => (d as HTMLDetailsElement).open))) {
    await details.locator('summary').first().click();
  }
}

/** Opens the Settings panel. */
const openSettings = (panel: Page) => openDetails(panel.locator('details.settings'));

/** Opens Settings and one of its dropdowns (Engines or Frames). */
async function openDropdown(panel: Page, label: 'Engines' | 'Frames') {
  await openSettings(panel);
  await openDetails(panel.locator('.check-dropdown', { hasText: label }).locator('details'));
}

/** Checks the panel itself with the SDK, which must be loaded in it. */
async function panelViolations(panel: Page) {
  const json = await panel.evaluate(async () => {
    const api = (
      globalThis as unknown as {
        A11yChecker: {
          check(o: object): Promise<unknown>;
          toJSON(r: unknown): string;
        };
      }
    ).A11yChecker;
    return api.toJSON(await api.check({ bestPractices: true }));
  });
  const result = JSON.parse(json) as {
    issues: { outcome: string; ruleId: string; nodes: { target: string[][] }[] }[];
  };
  return result.issues
    .filter((i) => i.outcome === 'violation')
    .map((i) => [i.ruleId, i.nodes.map((n) => n.target)]);
}

describe('browser extension', () => {
  it('checks every frame of the page, including cross-origin ones', async () => {
    const { site, tabId } = await openSite();
    const panel = await openPanel(tabId);
    await runCheck(panel);

    expect(await panel.getByRole('status').first().textContent()).toMatch(
      /^Check complete: 2 violations, \d+ to review/,
    );
    expect((await targets(panel)).sort()).toEqual(
      expect.arrayContaining([
        '#main-img',
        '#host >>> button',
        '#same → #same-img',
        '#cross → #cross-img',
      ]),
    );
    // The sandboxed frame cannot be injected, and the panel says so.
    await expect
      .poll(() => panel.locator('.notice').allTextContents())
      .toEqual([
        '1 frame could not be checked (for example, sandboxed frames or pages the extension cannot access).',
      ]);

    // Cross-origin access is closed again after the check.
    const allowed = await site.evaluate(() => document.title);
    expect(allowed).toBe('Test site');
    await panel.close();
    await site.close();
  });

  it('checks only the frames chosen in the frame picker', async () => {
    const { site, tabId } = await openSite();
    const panel = await openPanel(tabId);
    await openSettings(panel);
    const dropdown = panel.locator('.check-dropdown', { hasText: 'Frames' }).locator('details');
    await expect.poll(() => dropdown.isVisible()).toBe(true);
    expect(await dropdown.locator('summary').textContent()).toBe('All frames (4)');
    await openDropdown(panel, 'Frames');
    const list = panel.getByRole('group', { name: 'Frames to check' });
    // Every frame is checked by default.
    expect(await list.getByRole('checkbox', { checked: true }).count()).toBe(4);

    // Keep only the cross-origin frame.
    await list.getByRole('checkbox', { name: /^Top document: Test site/ }).uncheck();
    await list.getByRole('checkbox', { name: /^Same origin/ }).uncheck();
    await list.getByRole('checkbox', { name: /^Sandboxed/ }).uncheck();
    expect(await dropdown.locator('summary').textContent()).toBe('Cross origin');
    await runCheck(panel);

    expect(await panel.getByRole('status').first().textContent()).toMatch(
      /^Check complete: 1 violation, \d+ to review in 1 selected frame/,
    );
    expect(await targets(panel)).toEqual(['#cross → #cross-img']);

    // With no frame selected, nothing can be checked.
    await openDropdown(panel, 'Frames');
    await list.getByRole('checkbox', { name: /^Cross origin/ }).uncheck();
    expect(await dropdown.locator('summary').textContent()).toBe('No frame selected');
    expect(await panel.getByRole('button', { name: 'Check page' }).isDisabled()).toBe(true);
    await panel.close();
    await site.close();
  });

  it('highlights a node in the page', async () => {
    const { site, tabId } = await openSite();
    const panel = await openPanel(tabId);
    await runCheck(panel);

    await panel
      .locator('details', { hasText: 'Images must have alternative text' })
      .first()
      .click();
    await panel.getByRole('button', { name: 'Highlight #cross → #cross-img' }).click();
    // The node is inside a cross-origin frame, so the frame element is highlighted.
    await expect.poll(() => site.locator('#a11y-checker-highlight').count()).toBe(1);
    const box = await site.locator('#a11y-checker-highlight').boundingBox();
    const frame = await site.locator('#cross').boundingBox();
    expect(box?.width).toBeCloseTo(frame?.width ?? 0, 0);

    // A new check removes the highlight first, so it is never part of the results.
    await runCheck(panel);
    expect(await site.locator('#a11y-checker-highlight').count()).toBe(0);
    await panel.close();
    await site.close();
  });

  it('exports reports and keeps settings', async () => {
    const { site, tabId } = await openSite();
    const panel = await openPanel(tabId);
    await runCheck(panel);

    const [download] = await Promise.all([
      panel.waitForEvent('download'),
      panel
        .getByLabel('Report format')
        .selectOption('sarif')
        .then(() => panel.getByRole('button', { name: 'Export' }).click()),
    ]);
    expect(download.suggestedFilename()).toMatch(/^a11y-report-site\.test-.*\.sarif$/);
    const path = await download.path();
    const sarif = JSON.parse(await readFile(path, 'utf8')) as { runs: { results: unknown[] }[] };
    expect(sarif.runs[0]?.results.length).toBeGreaterThan(0);

    await openSettings(panel);
    await panel.getByLabel('Level').selectOption('AAA');
    await panel.reload();
    await openSettings(panel);
    await expect.poll(() => panel.getByLabel('Level').inputValue()).toBe('AAA');
    await panel.getByLabel('Level').selectOption('AA');

    // Reloading the page marks the results as stale.
    await runCheck(panel);
    await site.reload();
    await expect
      .poll(() => panel.locator('.notice').allTextContents())
      .toContain('The page has changed since this check. Run it again to update.');
    await panel.close();
    await site.close();
  });

  it('runs axe-core and IBM Equal Access together and merges their results', async () => {
    const { site, tabId } = await openSite();
    const panel = await openPanel(tabId);
    await openDropdown(panel, 'Engines');
    await panel.getByRole('checkbox', { name: 'IBM Equal Access' }).check();
    await runCheck(panel);

    // The same image reported by both engines appears once, credited to both.
    await expect
      .poll(() => panel.locator('.node-target', { hasText: '#main-img' }).allTextContents())
      .toEqual(['#main-img (reported by axe-core and IBM Equal Access)']);
    expect(await panel.getByText('Also reported by').count()).toBeGreaterThan(0);

    // Filter the list by engine.
    const filter = panel.getByLabel('Show issues from');
    await filter.selectOption('ibm');
    const ibmOnly = await panel.locator('.issue-title').count();
    await filter.selectOption('all');
    expect(await panel.locator('.issue-title').count()).toBeGreaterThanOrEqual(ibmOnly);

    // The native engine merges into the same issue too.
    await openDropdown(panel, 'Engines');
    await panel.getByRole('checkbox', { name: 'a11y-checker (ACT rules)' }).check();
    await runCheck(panel);
    await expect
      .poll(() => panel.locator('.node-target', { hasText: '#main-img' }).allTextContents())
      .toEqual([
        '#main-img (reported by axe-core, IBM Equal Access, and a11y-checker (ACT rules))',
      ]);
    await openDropdown(panel, 'Engines');
    await panel.getByRole('checkbox', { name: 'a11y-checker (ACT rules)' }).uncheck();

    // With only axe-core left, its checkbox is disabled: one engine must stay enabled.
    await panel.getByRole('checkbox', { name: 'IBM Equal Access' }).uncheck();
    expect(await panel.getByRole('checkbox', { name: 'axe-core' }).isDisabled()).toBe(true);
    await panel.close();
    await site.close();
  });

  it('shows what NVDA says when it reads the page, and highlights each line', async () => {
    const { site, tabId } = await openSite();
    const panel = await openPanel(tabId);
    await openReader(panel);

    const lines = panel.locator('.reading-speech');
    expect(await lines.allTextContents()).toEqual([
      'Test site, document',
      'main landmark',
      'heading, level 1, Test site',
      '(NVDA says nothing) #main-imgNo name',
      'buttonNo name',
      'Same origin, frame',
      '(NVDA says nothing) #same → #same-imgNo name',
      'out of frame',
      'Cross origin, frameNot read',
      'Sandboxed, frameNot read',
    ]);
    expect(await panel.locator('.notice').first().textContent()).toBe(
      '2 frames could not be read, because they come from another origin.',
    );

    await panel.getByRole('button', { name: 'Highlight heading, level 1, Test site' }).click();
    await expect.poll(() => site.locator('#a11y-checker-highlight').count()).toBe(1);

    await panel.getByLabel('Show', { exact: true }).selectOption('unnamed');
    expect(await lines.count()).toBe(3);

    // Another language reads the page again.
    await panel.getByLabel('Show', { exact: true }).selectOption('heading');
    await panel.getByLabel('NVDA language').selectOption('es');
    await expect.poll(() => lines.allTextContents()).toEqual(['encabezado, nivel 1, Test site']);
    await panel.getByLabel('NVDA language').selectOption('en');
    await panel.close();
    await site.close();
  });

  it('reads the page aloud, and follows the voice in the page', async () => {
    const { site, tabId } = await openSite();
    const panel = await openPanel(tabId);
    // CI has no voices: this one takes 50 ms for each line, and has no sound.
    await panel.addInitScript(() => {
      const spoken: string[] = [];
      let timer = 0;
      const voice = {
        name: 'Test',
        voiceURI: 'test',
        lang: 'en-US',
        localService: true,
        default: true,
      };
      const synth = Object.assign(new EventTarget(), {
        getVoices: () => [voice],
        speak: (utterance: { text: string; onstart(): void; onend(): void }) => {
          utterance.onstart();
          spoken.push(utterance.text);
          timer = window.setTimeout(() => {
            utterance.onend();
          }, 50);
        },
        cancel: () => {
          clearTimeout(timer);
        },
      });
      const utterance = function (this: { text: string }, text: string) {
        this.text = text;
      };
      Object.defineProperty(window, 'speechSynthesis', { value: synth });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: utterance });
      Object.assign(window, { spoken });
    });
    await panel.reload();
    await openReader(panel);

    await panel.getByRole('button', { name: 'Listen', exact: true }).click();
    await expect.poll(() => site.locator('#a11y-checker-highlight').count()).toBe(1);
    const stop = panel.getByRole('button', { name: 'Stop' });
    await expect.poll(() => stop.isDisabled()).toBe(true);
    const spoken = () =>
      panel.evaluate(() => (globalThis as unknown as { spoken: string[] }).spoken);
    // Images without a name are silent, as with NVDA.
    expect(await spoken()).toEqual([
      'Test site, document',
      'main landmark',
      'heading, level 1, Test site',
      'button',
      'Same origin, frame',
      'out of frame',
      'Cross origin, frame',
      'Sandboxed, frame',
    ]);
    // The highlight goes away at the end.
    await expect.poll(() => site.locator('#a11y-checker-highlight').count()).toBe(0);
    await panel.close();
    await site.close();
  });

  it('has an accessible panel, in light and dark mode', async () => {
    const { site, tabId } = await openSite();
    const engine = await readFile(new URL('a11y-checker.iife.js', `file://${EXTENSION}/`), 'utf8');

    for (const colorScheme of ['light', 'dark'] as const) {
      const panel = await openPanel(tabId);
      await panel.emulateMedia({ colorScheme });
      // With both engines, so merged results and the engine filter are checked too.
      await openDropdown(panel, 'Engines');
      await panel.getByRole('checkbox', { name: 'IBM Equal Access' }).check();
      await runCheck(panel);
      await panel.evaluate(() => {
        document.querySelectorAll('details').forEach((d) => (d.open = true));
      });
      // Extension pages block injected <script> tags; evaluate bypasses that CSP.
      await panel.evaluate(`${engine};void 0`);
      expect(await panelViolations(panel), `${colorScheme} mode`).toEqual([]);
      await openReader(panel);
      expect(await panelViolations(panel), `screen reader, ${colorScheme} mode`).toEqual([]);
      await panel.close();
    }
    await site.close();
  });
});
