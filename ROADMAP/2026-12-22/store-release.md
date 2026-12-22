# Send the extension to the stores from the Release workflow

Completes M3 ([mvp.md](../2026-11-26/mvp.md)), whose store submissions are still pending.

## Goal

One run of the Release workflow publishes the npm packages, the GitHub release and the
browser extension in the Chrome Web Store and Firefox Add-ons.

## Scope

- `stores.yml`: one job per store, called by `release.yml` and also run by hand, with a
  dry run that only checks the credentials.
- No Google key in GitHub: identity federation (OIDC), as for npm.
- Out of scope: Edge and Opera (`wxt submit` supports both), and updating the listings.

## Who does what

- Owner: the first submission to each store, the Google Cloud and Mozilla credentials and
  the settings of the `production` environment. The steps are in the extension's README.
- Repository: everything else.

```mermaid
gantt
    title Extension in the stores
    dateFormat YYYY-MM-DD
    section Repository
    Workflow and documentation        :a1, 2026-12-22, 1d
    section Owner
    First submission to each store    :b1, after a1, 3d
    Credentials and dry run           :b2, after b1, 1d
    section Release
    First automatic submission        :milestone, c1, after b2, 0d
```

## Risks

- The reviews take as long as each store decides; access to every site usually makes
  Chrome's slower.
- The first real run is the only full test of the upload: the dry run stops before it.
