import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  use: {
    channel: "chrome",
    baseURL: "http://127.0.0.1:4198",
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: "python3 -m http.server 4198 --bind 127.0.0.1 --directory dist",
    url: "http://127.0.0.1:4198",
    reuseExistingServer: false,
  },
  timeout: 30000,
  expect: { timeout: 4000 },
});
