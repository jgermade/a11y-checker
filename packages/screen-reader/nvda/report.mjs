// Turns nvda/results/*.json into a Markdown table (stdout), for the workflow summary.
import { readdir, readFile } from 'node:fs/promises';

const dir = new URL('./results/', import.meta.url);
const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.json')).sort();
const rows = await Promise.all(
  files.map(async (f) => JSON.parse(await readFile(new URL(f, dir), 'utf8'))),
);
const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');

const matched = rows.filter((r) => r.match).length;
console.log(`## NVDA speech vs. announceNvda()\n\n${matched} of ${rows.length} cases match.\n`);
console.log('| Case | Predicted | NVDA said | Missing |');
console.log('| --- | --- | --- | --- |');
for (const r of rows) {
  console.log(
    `| ${r.match ? '✅' : '❌'} ${cell(r.id)} | ${cell(r.predicted)} | ${cell(r.spoken)} | ${cell(r.missing.join(', '))} |`,
  );
}
