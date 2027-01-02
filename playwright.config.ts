import { defineConfig } from '@playwright/test'

const local = 'http://127.0.0.1:4173'
const baseURL = process.env.PANDA_TEST_URL || local

export default defineConfig({
  testDir: './tests',
  workers: 2,
  snapshotPathTemplate: '{testDir}/../test-results/{projectName}/{testFilePath}/{testName}/{arg}{ext}',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL,
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: baseURL === local ? {
    command: 'wrangler dev --local --ip 127.0.0.1 --port 4173 --inspector-port 0 --log-level error',
    env: { WRANGLER_SEND_METRICS: 'false' },
    url: local,
    timeout: 60_000,
  } : undefined,
})
