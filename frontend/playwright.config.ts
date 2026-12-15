import { defineConfig, devices } from "@playwright/test";

const python = process.env.PYTHON_EXECUTABLE ? `"${process.env.PYTHON_EXECUTABLE}"` : "python";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  use: { baseURL: "http://127.0.0.1:5178", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL } }],
  webServer: [
    {
      command: `${python} -m uvicorn app.main:app --app-dir ../backend --host 127.0.0.1 --port 8011 --no-access-log`,
      url: "http://127.0.0.1:8011/api/health",
      env: { DEMO_MODE: "true" },
    },
    {
      command: "npm run dev -- --host 127.0.0.1 --port 5178 --strictPort --configLoader runner",
      url: "http://127.0.0.1:5178",
      env: { API_PROXY_TARGET: "http://127.0.0.1:8011" },
    },
  ],
});

