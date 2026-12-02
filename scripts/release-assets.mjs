// Collects the files attached to a GitHub release into a directory:
// - the browser extension zips, already in the directory (from build.yml), renamed
//   so the extension is recognizable: a11y-checker-0.3.0-chrome.zip →
//   a11y-checker-extension-0.3.0-chrome.zip (also firefox and sources);
// - the npm tarball of every public package (`pnpm pack`, as published);
// - the standalone browser bundles (IIFE) of the SDK and the engines.
// The packages must be built first (their dist/ folders are packed).
//
// Usage: node scripts/release-assets.mjs <output-dir>
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

const out = process.argv[2];
if (!out) {
  console.error('usage: node scripts/release-assets.mjs <output-dir>');
  process.exit(1);
}
const outDir = resolve(out);
mkdirSync(outDir, { recursive: true });

const packagesDir = resolve('packages');

// WXT names the zips after the extension's name ("a11y-checker"), like the SDK bundle.
for (const file of readdirSync(outDir)) {
  const match = /^a11y-checker-(\d[^-]*(?:-[^-]+)*?)-(chrome|firefox|sources)\.zip$/.exec(file);
  if (match) {
    renameSync(
      join(outDir, file),
      join(outDir, `a11y-checker-extension-${match[1]}-${match[2]}.zip`),
    );
  }
}

const BUNDLES = [
  'sdk/dist/a11y-checker.iife.js',
  'engine-native/dist/engine-native.iife.js',
  'engine-ibm/dist/engine-ibm.iife.js',
];

for (const dir of readdirSync(packagesDir).sort()) {
  const manifestPath = join(packagesDir, dir, 'package.json');
  if (!existsSync(manifestPath)) continue;
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (manifest.private) continue;
  // pnpm pack replaces workspace: ranges with real versions, as pnpm publish does.
  execFileSync('pnpm', ['pack', '--pack-destination', outDir], {
    cwd: join(packagesDir, dir),
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}

const version = JSON.parse(readFileSync(join(packagesDir, 'core/package.json'), 'utf8')).version;
for (const bundle of BUNDLES) {
  const source = join(packagesDir, bundle);
  if (!existsSync(source)) {
    console.error(`missing ${bundle}: build the packages first`);
    process.exit(1);
  }
  // a11y-checker.iife.js → a11y-checker-0.3.0.iife.js
  const name = bundle
    .split('/')
    .pop()
    .replace(/\.iife\.js$/, `-${version}.iife.js`);
  copyFileSync(source, join(outDir, name));
}

for (const file of readdirSync(outDir).sort()) console.log(file);
