import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';
import { userNames } from './utils/users';

// The .env file lives in the repo root (shared by all tasks), one folder above this file.
// Variables already set (container env, CI secrets) win over the file.
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export default defineConfig({
  testDir: '.',
  // Once before all tests: links the CLI profiles into the CLI profile folder; its returned function removes them at the end.
  globalSetup: './utils/global-setup.ts',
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
    // One project per user from data/akeyless-users.json (restricted, builder): the same functional tests run
    // for each user (like a parametrized fixture in pytest). "userName" is read by tests/fixtures.ts.
    // The tests type the real key and open the avatar menu (shows the Access ID), so the automatic
    // screenshot and trace are off; only the masked step pictures are kept. No saved login state:
    // Sign Out ends the token on the server, so every test logs in by itself.
    ...userNames().map((name) => ({
      name,
      testMatch: /tests\/login\.spec\.ts/,
      use: { userName: name, screenshot: 'off' as const, trace: 'off' as const },
    })),
    // Page tests (navigation, items, gateway): the same users. The login happens in a fixture with masked pictures; the
    // automatic screenshot is ON here because the typed key is gone from the page after Sign in and the avatar menu stays closed.
    // Trace stays off: a trace would record the typed key.
    ...userNames().map((name) => ({
      name: `${name}-pages`,
      testMatch: /tests\/(navigation|items|items-create-form|items-create|gateways)\.spec\.ts/,
      use: { userName: name, trace: 'off' as const },
    })),
    // Negative tests that need no user: they run once, with the automatic screenshot (only fake values are typed).
    {
      name: 'negative',
      testMatch: /tests\/.*-negative\.spec\.ts/,
    },
    // B19: Akeyless CLI tests. No browser, no login: the tests only run the CLI (utils/cli.ts), so no screenshot or trace.
    //   npx playwright test --project=cli
    {
      name: 'cli',
      testMatch: /tests\/cli\/.*\.spec\.ts/,
      use: { screenshot: 'off' as const, trace: 'off' as const },
    },
  ],
});
