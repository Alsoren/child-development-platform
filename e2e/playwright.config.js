import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  // The tests share one SQLite database, so they run one after another.
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      // Backend: fresh demo data, mock AI (no real provider in tests).
      command: 'npm --prefix ../server run seed && npm --prefix ../server start',
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: !process.env.CI,
      env: { AI_PROVIDER: 'mock', JWT_SECRET: process.env.JWT_SECRET || 'e2e-secret', JWT_EXPIRES_IN: '1h' },
    },
    {
      command: 'npm --prefix ../client run dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
    },
  ],
});