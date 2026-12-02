// Turns nvda/results/<language>/*.json into a Markdown table (stdout), for the
// workflow summary. Usage: node report.mjs [en|es]
import { readdir, readFile } from 'node:fs/promises';

const language = process.argv[2] === 'es' ? 'es' : 'en';
const dir = new URL(`./results/${language}/`, import.meta.url);
const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.json')).sort();
const rows = await Promise.all(
  files.map(async (f) => JSON.parse(await readFile(new URL(f, dir), 'utf8'))),
);
const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');

const read = rows.filter((r) => !r.notRead);
const matched = read.filter((r) => r.match).length;
const notRead = rows.length - read.length;
console.log(
  `## NVDA speech vs. announceNvda() (${language === 'es' ? 'Spanish' : 'English'})\n\n${matched} of ${read.length} cases read by NVDA match.` +
    (notRead ? ` ${notRead} not read (NVDA automation lost the page).` : '') +
    '\n',
);
console.log('| Case | Predicted | NVDA said | Missing |');
console.log('| --- | --- | --- | --- |');
for (const r of rows) {
  console.log(
    `| ${r.notRead ? '⚪' : r.match ? '✅' : '❌'} ${cell(r.id)} | ${cell(r.predicted)} | ${
      r.notRead ? '(not read)' : cell(r.spoken)
    } | ${cell(r.missing.join(', '))} |`,
  );
}
