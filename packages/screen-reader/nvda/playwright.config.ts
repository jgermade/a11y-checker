import { withGuidepup } from '@guidepup/playwright';
import { devices } from '@playwright/test';

// NVDA with Chrome, the combination the project owner's auditor uses.
export default withGuidepup({
  testDir: '.',
  testMatch: '*.spec.ts',
  reporter: [['list']],
  timeout: 3 * 60 * 1000,
  retries: 2,
  outputDir: '../../../node_modules/.cache/a11y-nvda-results',
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
});
