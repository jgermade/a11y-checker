// Prints the GitHub release notes of a version: the CHANGELOG.md section of that
// version for every package, grouped by package. Entries that only bump internal
// dependencies are left out.
//
// Usage: node scripts/release-notes.mjs <version>
import { readdirSync, readFileSync } from 'node:fs';

const version = process.argv[2];
if (!version) {
  console.error('usage: node scripts/release-notes.mjs <version>');
  process.exit(1);
}

const packagesDir = new URL('../packages/', import.meta.url);

/** The body of the `## <version>` section of a changelog, or ''. */
export function changelogSection(changelog, wanted) {
  const lines = changelog.split('\n');
  const start = lines.findIndex((line) => line.trim() === `## ${wanted}`);
  if (start === -1) return '';
  const end = lines.findIndex((line, i) => i > start && /^## /.test(line));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join('\n')
    .trim();
}

/** Top-level bullets of a section ("- text", with its indented continuation lines). */
function bullets(section) {
  const result = [];
  for (const line of section.split('\n')) {
    if (line.startsWith('- ')) result.push(line.slice(2));
    else if (/^\s+\S/.test(line) && result.length > 0) result[result.length - 1] += `\n${line}`;
  }
  return result;
}

// Every change once, with the packages it applies to (all packages share a version,
// so the same changeset often appears in several changelogs).
const changes = new Map();
for (const dir of readdirSync(packagesDir).sort()) {
  let manifest;
  let changelog;
  try {
    manifest = JSON.parse(readFileSync(new URL(`${dir}/package.json`, packagesDir), 'utf8'));
    changelog = readFileSync(new URL(`${dir}/CHANGELOG.md`, packagesDir), 'utf8');
  } catch {
    continue;
  }
  for (const bullet of bullets(changelogSection(changelog, version))) {
    // "8b789ff: text" → "text"; dependency bumps are noise in release notes.
    const text = bullet.replace(/^[0-9a-f]{7,40}: /, '').trim();
    if (/^Updated dependencies/.test(text)) continue;
    const packages = changes.get(text) ?? [];
    packages.push(manifest.name);
    changes.set(text, packages);
  }
}

const lines = [...changes].map(
  ([text, packages]) => `- ${text}\n\n  _${packages.map((name) => `\`${name}\``).join(', ')}_`,
);
console.log(
  lines.length > 0 ? lines.join('\n\n') : `Release ${version}. See the package changelogs.`,
);
