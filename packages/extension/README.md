# a11y-checker browser extension

A DevTools panel for Chrome and Firefox that checks the inspected page against WCAG
2.0–2.2 (levels A–AAA) with the [a11y-checker SDK](../sdk).

## Features

- **Check page**: checks the whole page, including shadow DOM and iframes, both
  same-origin and cross-origin.
- **Frames**: when the page has iframes, Settings has a Frames dropdown with a checkbox
  per frame (nested same-origin frames and frames inside shadow DOM included), all
  checked by default, to limit the results to the chosen ones. Every frame is still
  checked, because axe-core needs to run in each one; only the results are filtered.
  Frames nested inside a cross-origin frame cannot be listed: their results belong to
  that frame.
- **Results** are split into violations and items that need manual review. They can be
  grouped by impact, rule or WCAG criterion, and each one links to the WCAG criterion,
  the W3C ACT rules and the rule documentation. The impact counters (critical, serious,
  moderate, minor) filter the list; critical is filled and the other levels are
  outlined, each in its own tone.
- **Screen reader**: what the NVDA screen reader says when it reads the whole page, line by
  line, in English or Spanish. The lines can be filtered as in NVDA's Elements List
  (headings, landmarks, links, form fields… or only the elements without a name), and each
  one can be highlighted in the page. **Listen** reads them aloud with a voice of the
  system, with pause, previous and next line, and speed; the page follows the voice. It is
  a [model of NVDA](../screen-reader), not NVDA itself, and the voice is not NVDA's. Frames
  of another origin are not read.
- **Highlight** marks an element in the page. **Inspect** (in DevTools only) opens the
  element in the Elements panel.
- **Engines**: axe-core (default), IBM Equal Access, and a11y-checker's own ACT rules, in
  any combination. Issues that several engines report on the same element are merged and
  credited to each of them, and results can be filtered by engine.
- **Header**: one line with Check page, the profile, Export (a button with a format
  select) and Settings, followed by a summary such as "WCAG 2.2 AA · axe-core · all
  frames". Settings (WCAG version and level, best practices, needs review, engines,
  grouping and frames) open in a panel over the results. Settings are saved.
- **Export** to JSON, SARIF 2.1.0 or a standalone HTML report.
- The panel warns when the page has changed since the last check, and when some frames
  could not be checked (for example, sandboxed frames).

## How it works

Nothing runs in a page until **Check page** or **Read page** is clicked. With Check page, the background service
worker:

1. Injects the SDK's IIFE bundle (`a11y-checker.iife.js`, axe-core included) into every
   frame of the tab that does not have it yet. If IBM Equal Access is enabled, it also
   injects `engine-ibm.iife.js` into the top frame; that engine walks same-origin frames
   by itself. Both run in the extension's isolated world, so page scripts cannot see or
   tamper with them.
2. Lets the frames of that tab, and only those origins, exchange results across origins.
3. Runs the check from the top frame and sends the result to the panel.
4. Restores the same-origin default, so no cross-origin channel stays open.

**Read page** injects the same SDK bundle into the top frame only, and runs its `readNvda()`.
The voice comes from the browser's speech synthesis. Only voices that run in the computer are
offered, because the others send the text to a server.

Results never leave the browser. Highlighting draws an overlay in the page, and the
overlay is removed before each new check.

## Permissions

| Permission                 | Why                                                             |
| -------------------------- | --------------------------------------------------------------- |
| `scripting`                | Inject the checker into the inspected page when you run a check |
| `storage`                  | Remember your settings                                          |
| `<all_urls>` (host access) | Check any page you inspect, including its cross-origin iframes  |

## Development

```bash
pnpm install
pnpm --filter @a11y-checker/sdk build    # the extension ships the SDK's IIFE bundle
pnpm --filter @a11y-checker/extension dev           # Chrome, with live reload
pnpm --filter @a11y-checker/extension dev:firefox   # Firefox
```

To load a production build by hand:

```bash
pnpm build
```

- **Chrome**: open `chrome://extensions`, enable _Developer mode_, choose _Load
  unpacked_, and select `packages/extension/.output/chrome-mv3`.
- **Firefox**: open `about:debugging#/runtime/this-firefox`, choose _Load Temporary
  Add-on_, and select `packages/extension/.output/firefox-mv3/manifest.json`.

Then open DevTools on any page and select the **a11y-checker** panel.

### Tests

- `test/*.test.ts` (unit, happy-dom): settings, grouping, export, reading, voice.
- `test/locate.browser.test.ts` (Chromium): finding and highlighting nodes through shadow
  DOM and frames.
- `test/extension.e2e.test.ts` loads the built Chrome extension in Chromium. It opens the
  panel as a regular extension page with `?tabId=<id>` (the same code without DevTools)
  and checks a test site that has shadow DOM and same-origin, cross-origin and sandboxed
  iframes. It covers highlighting, export, settings, stale results, and the panel's own
  accessibility in light and dark mode.

### Packaging for the stores

From the repository root:

```bash
make extension
```

It builds the workspace packages the extension bundles, writes the zips (Chrome,
Firefox, and the sources archive AMO reviewers rebuild from), runs Mozilla's add-on
linter on the Firefox build, and lists the zips. The linter reports warnings for
`Function`/`innerHTML` in axe-core and Preact; [STORE.md](STORE.md) explains them for
the reviewers. The version is the one in `package.json`, which the Release workflow
bumps together with the npm packages.

The zips are written to `.output/`:

- `a11y-checker-<version>-chrome.zip` for the Chrome Web Store.
- `a11y-checker-<version>-firefox.zip` and `a11y-checker-<version>-sources.zip` for
  Firefox Add-ons (AMO).

CI also attaches them to every run as the `browser-extension` artifact. See
[STORE.md](STORE.md) for the listing texts and review notes.

### Publishing

The first version goes up by hand; the **Release** workflow sends every later one.

#### The first version, by hand

Neither store can create an item through its API. Take the zips from the latest
[GitHub release](https://github.com/jgermade/a11y-checker/releases):

1. **Chrome Web Store** ([developer dashboard](https://chrome.google.com/webstore/devconsole)):
   create a new item and upload `*-chrome.zip`. Fill in the listing and the permission
   justifications from [STORE.md](STORE.md), then submit for review. An _Unlisted_
   visibility keeps the beta reachable only through its link.
2. **Firefox Add-ons** ([developer hub](https://addons.mozilla.org/developers/)):
   _Submit a New Add-on_, distributed on the site, and upload `*-firefox.zip`. Answer
   that the add-on uses a build tool and upload `*-sources.zip`. The build steps for the
   reviewers are in [STORE.md](STORE.md).

#### Later versions, automatically

The last job of the Release workflow calls `.github/workflows/stores.yml`, which sends
the zips of the new GitHub release with `wxt submit`. Each store publishes the version
once its review approves it. For Firefox it also sends the sources archive and the notes
for the reviewers from [STORE.md](STORE.md). Changes to the listing are still made by
hand in each dashboard.

A store without its settings is skipped with a warning. If a store fails, npm, the GitHub
release and the other store are not affected: re-run the failed job, or run the
**Extension stores** workflow with the version. By default that workflow is a dry run,
which checks the credentials and sends nothing.

A version still waiting for its review in the Chrome Web Store is replaced by the new one.

#### Settings

They go in GitHub, in _Settings → Environments → production_. Limit that environment to
the `main` branch (_Deployment branches and tags_).

**Firefox**, as _secrets_, from the
[API keys page](https://addons.mozilla.org/developers/addon/api/key/):

- `FIREFOX_JWT_ISSUER`: the JWT issuer.
- `FIREFOX_JWT_SECRET`: the JWT secret.

**Chrome**, as _variables_. No key is stored: for each run, GitHub proves its identity to
Google and gets a token that lasts ten minutes.

- `CHROME_EXTENSION_ID`: the ID of the item in the developer dashboard.
- `CHROME_PUBLISHER_ID`: in the dashboard, _Publisher → Settings_.
- `CHROME_SERVICE_ACCOUNT`: the email of the service account created below.
- `CHROME_WORKLOAD_IDENTITY_PROVIDER`: the name printed by the last command below.

To create the last two, the publisher's Google account needs 2-step verification and a
Google Cloud project. In [Cloud Shell](https://shell.cloud.google.com), with the ID of
that project in the first line:

```bash
PROJECT_ID=my-project
REPO=jgermade/a11y-checker
ACCOUNT="chrome-web-store@$PROJECT_ID.iam.gserviceaccount.com"

gcloud services enable chromewebstore.googleapis.com iamcredentials.googleapis.com \
  sts.googleapis.com --project="$PROJECT_ID"
gcloud iam service-accounts create chrome-web-store --project="$PROJECT_ID"

# Trust only this repository's `main` branch, in the `production` environment.
gcloud iam workload-identity-pools create github --project="$PROJECT_ID" --location=global
gcloud iam workload-identity-pools providers create-oidc a11y-checker \
  --project="$PROJECT_ID" --location=global --workload-identity-pool=github \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository == '$REPO' && assertion.ref == 'refs/heads/main' && assertion.environment == 'production'"

POOL="$(gcloud iam workload-identity-pools describe github \
  --project="$PROJECT_ID" --location=global --format='value(name)')"
gcloud iam service-accounts add-iam-policy-binding "$ACCOUNT" --project="$PROJECT_ID" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$POOL/attribute.repository/$REPO"

echo "CHROME_SERVICE_ACCOUNT=$ACCOUNT"
echo "CHROME_WORKLOAD_IDENTITY_PROVIDER=$POOL/providers/a11y-checker"
```

Then add the service account's email in the developer dashboard, under _Account_. Google
may take some minutes to apply the changes. Run the **Extension stores** workflow as a dry
run to check everything.
