// Prints the metadata sent to Firefox Add-ons (AMO) with each version of the browser
// extension: the notes for the reviewers, taken from packages/extension/STORE.md, which
// explain how to build the extension from the sources archive.
//
// Usage: node scripts/amo-metadata.mjs > amo.json
import { readFileSync } from 'node:fs';

const HEADING = '## Notes for Firefox reviewers';

const store = readFileSync(new URL('../packages/extension/STORE.md', import.meta.url), 'utf8');
const lines = store.split(/\r?\n/);
const start = lines.indexOf(HEADING);
if (start === -1) {
  console.error(`missing "${HEADING}" in packages/extension/STORE.md`);
  process.exit(1);
}
const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
const notes = lines
  .slice(start + 1, end === -1 ? undefined : end)
  .join('\n')
  .trim();

console.log(JSON.stringify({ version: { approval_notes: notes } }, null, 2));
