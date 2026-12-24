import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests. They need the running stack (API, database and web), so
 * start it first. They only ever target this machine.
 */
export default defineConfig({
    testDir: './e2e',
    outputDir: './test-results',
    workers: 1,
    reporter: 'list',
    timeout: 90_000,
    expect: { timeout: 15_000 },
    use: {
        baseURL: 'http://localhost:3130',
        // A trace would hold the typed password and the access tokens.
        trace: 'off',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
