import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

// Mã lần chạy dùng chung cho mọi worker (đặt ở tiến trình chính, worker kế thừa)
process.env.RUN_ID ??= Date.now().toString(36).toUpperCase();

const device = { chromium: devices['Desktop Chrome'], firefox: devices['Desktop Firefox'], webkit: devices['Desktop Safari'] }[env.browser];

export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  // Chạy song song (bonus): mỗi file/test độc lập, số worker cấu hình qua WORKERS
  fullyParallel: env.workers > 1,
  workers: process.env.CI ? 2 : env.workers,
  retries: Number(process.env.RETRIES ?? 1),
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: env.expectTimeout },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['allure-playwright', { resultsDir: 'allure-results', detail: true, suiteTitle: false }],
  ],
  use: {
    baseURL: env.baseUrl || 'http://localhost',
    headless: env.headless,
    testIdAttribute: 'data-testid',
    actionTimeout: env.actionTimeout,
    navigationTimeout: env.navigationTimeout,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    locale: 'vi-VN',
    ignoreHTTPSErrors: true,
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/, teardown: 'cleanup' },
    // Chạy SAU CÙNG: dọn mọi dữ liệu AUTOTEST còn sót (kể cả khi test fail giữa chừng)
    { name: 'cleanup', testMatch: /.*\.teardown\.ts/ },
    { name: env.browser, use: { ...device }, testIgnore: [/.*\.setup\.ts/, /.*\.teardown\.ts/], dependencies: ['setup'] },
  ],
});
