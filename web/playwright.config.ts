import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';

export default defineConfig({
  testDir: './src/test/e2e',
  fullyParallel: true,
  reporter: 'list',
  outputDir: './test-results', // generated on every run; keep it in .gitignore

  // Bugs #268 / #269: the defaults (30 s per test, 5 s per check) were too tight for the dev server.
  // One User Management case signs in, loads /users and talks to the remote database several times,
  // and the first request to each route also waits for Next.js to compile it.
  timeout: 90_000,
  expect: { timeout: 20_000 },

  // Starts the dev server's routes once, before the first test, so no test pays the compile time.
  globalSetup: './src/test/e2e/global-setup.ts',

  use: {
    baseURL,
    headless: process.env.PLAYWRIGHT_HEADLESS === 'true',
    trace: 'on-first-retry',
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npm run dev:test',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});