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
    // Per user (from data/akeyless-users.json: restricted, builder) there are three projects; "userName" is read by tests/fixtures.ts.
    // 1. "<user>-setup": logs in ONCE by typing the key and saves the login to auth/<user>.json (tests/auth.setup.ts).
    //    The key is typed there, so screenshot, trace and video are off.
    ...userNames().map((name) => ({
      name: `${name}-setup`,
      testMatch: /tests\/auth\.setup\.ts/,
      use: { userName: name, screenshot: 'off' as const, trace: 'off' as const, video: 'off' as const },
    })),
    // 2. "<user>-pages": page tests (navigation, items, gateway). They wait for the setup, load the saved login and open the
    //    console already logged in (the fixture "loggedIn"). No key is typed, so the automatic screenshot is ON.
    //    Trace stays off: B9 check (a deliberately failing test with trace on) found values of the saved login (a 35-character
    //    localStorage value, the origin and short ids) and many Authorization/Cookie headers inside trace.zip, so a failure trace
    //    could leak a session. Use the screenshot and error-context for these tests; the trace demo is the "diagnose-demo" project.
    ...userNames().map((name) => ({
      name: `${name}-pages`,
      testMatch: /tests\/(navigation|items|items-create-form|items-create|gateways)\.spec\.ts/,
      dependencies: [`${name}-setup`],
      use: { userName: name, trace: 'off' as const, storageState: `auth/${name}.json` },
    })),
    // 3. "<user>": the login test. It types the key and opens the avatar menu (shows the Access ID), so screenshot and trace
    //    are off; only the masked step pictures are kept. NO saved login (fresh browser) because Sign Out may end the token on
    //    the server. It depends on the "-pages" projects so that it runs last and cannot break their saved login.
    ...userNames().map((name) => ({
      name,
      testMatch: /tests\/login\.spec\.ts/,
      dependencies: [`${name}-pages`],
      use: { userName: name, screenshot: 'off' as const, trace: 'off' as const },
    })),
    // E2E: the whole create -> verify (UI + CLI) -> delete flow, builder only. Same login chain as "-pages".
    // Trace stays off for the same reason as "-pages" (B9 check: the e2e trace also held saved-login values).
    //   npx playwright test --project=e2e
    {
      name: 'e2e',
      testMatch: /tests\/e2e\.spec\.ts/,
      dependencies: ['builder-setup'],
      use: { userName: 'builder', trace: 'off' as const, storageState: 'auth/builder.json' },
    },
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
    // B9: deliberately failing demo (trace + screenshot). Exists ONLY when DIAGNOSE_DEMO=1, so a normal run and --list never see it.
    //   npm run test:fail-demo   (exits non-zero on purpose). No login, no typing: nothing secret in the trace.
    ...(process.env.DIAGNOSE_DEMO === '1'
      ? [{
          name: 'diagnose-demo',
          testMatch: /tests\/diagnose-demo\.spec\.ts/,
          use: { trace: 'on' as const, screenshot: 'on' as const },
        }]
      : []),
  ],
});
