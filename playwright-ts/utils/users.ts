import { test } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import expectedData from '../data/expected-by-user.json';

// Users and expected results per user. Two small data files, one helper each (like pytest fixtures + a parametrize table).
//  - Users: data/akeyless-users.json in the REPO ROOT. It stores only the NAMES of the environment variables,
//    the real values stay in .env / CI secrets. In the container the root data folder is mounted at /data.
//  - Expected results: playwright-ts/data/expected-by-user.json (test id -> user -> pass | denied | skip).

const USERS_FILE = path.resolve(__dirname, '../../data/akeyless-users.json');

export type UserName = string; // a key of "users" in akeyless-users.json, for example 'restricted' or 'builder'

// Reads and parses the users file (the one place that does it).
function readUsers(): Record<string, { env: { accessId: string; accessKey: string } }> {
  return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')).users;
}

// The user names, in file order. The Playwright projects are built from this list.
export function userNames(): UserName[] {
  return Object.keys(readUsers());
}

// The Access ID and Access Key of one user, read from the environment. Never print or attach the result.
// A missing value fails with the VARIABLE NAME only (never a value).
export function credentialsOf(user: UserName): { accessId: string; accessKey: string } {
  const env = readUsers()[user]?.env;
  if (!env) throw new Error(`Unknown user "${user}" (see data/akeyless-users.json)`);
  const accessId = process.env[env.accessId];
  const accessKey = process.env[env.accessKey];
  if (!accessId) throw new Error(`${env.accessId} is missing or empty (set it in .env or CI secrets)`);
  if (!accessKey) throw new Error(`${env.accessKey} is missing or empty (set it in .env or CI secrets)`);
  return { accessId, accessKey };
}

type Expected = { result: 'pass' | 'denied' | 'skip'; reason?: string };
const expected = expectedData as unknown as Record<string, Record<string, Expected>>;

// What must happen for this test id and user. 'skip' skips the test here (with the reason shown in the report);
// otherwise the test continues and gets 'pass' (do the action, expect success) or 'denied' (expect the refusal).
export function expectedResult(testId: string, user: UserName): 'pass' | 'denied' {
  const entry = expected[testId]?.[user];
  if (!entry) throw new Error(`No expected result for ${testId} / ${user} in data/expected-by-user.json`);
  test.skip(entry.result === 'skip', entry.reason ?? 'not applicable for this user');
  return entry.result as 'pass' | 'denied';
}
