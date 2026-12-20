import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';
import { STATE_FILE } from './auth/paths';

// The .env file lives in the repo root (shared by all tasks), one folder above this file.
// Variables already set (container env, CI secrets) win over the file.
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export default defineConfig({
  testDir: '.',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    // Allure results of the UI stage; the unified report is generated from this folder plus the checks folder.
    // detail:false = Playwright's own steps (like Fill "<typed value>") are not recorded, so the typed Access ID
    // and Key never reach the results. Own steps and screenshots are kept. The custom reporter also drops traces.
    ['./reporters/allure-safe.ts', { resultsDir: 'allure-results/ui', detail: false }],
  ],
  use: {
    // Host: the gateway is on 127.0.0.1:8000. In the container BASE_URL=http://gateway:8000 (service name).
    baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:8000',
    trace: 'retain-on-failure',      // keep a trace only on failure
    // Evidence: one screenshot at the end of EVERY test (pass or fail). Screenshots are small;
    // video is off because it takes much more space. The setup project turns off the automatic ones.
    screenshot: 'on',
    video: 'off',
  },
  projects: [
    // 1) Logs in and saves the session. Automatic trace/screenshot/video are off here: they would record
    //    the typed key. Only the masked step pictures taken by evidence() are made.
    {
      name: 'setup',
      testMatch: /auth\/login\.setup\.ts/,
      use: { trace: 'off', screenshot: 'off', video: 'off' },
    },
    // 2) The tests, starting already logged in. "dependencies" = setup always runs first.
    {
      name: 'chromium',
      testMatch: /tests\/.*\.spec\.ts/,
      dependencies: ['setup'],
      use: { storageState: STATE_FILE },
    },
  ],
});
