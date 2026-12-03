import { defineConfig, devices } from "@playwright/test"

const PORT = 3199

// Smoke tests run against the signed-out workspace preview, which uses sample
// data held in the browser, so they need no database or auth keys.
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `next dev --hostname localhost --port ${PORT}`,
    url: `http://localhost:${PORT}/workspace/preview`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: { NEXT_PUBLIC_WEB_BETA: "true" },
  },
})
