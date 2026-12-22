import created from '../data/static-secret-create.json';
import path from 'path';
import fs from 'fs';

// The folder of ALL test objects (UI and CLI tests): env AKEYLESS_TEST_FOLDER. It is REQUIRED and has no default in git
// (globalSetup calls assertTestFolder, so a missing value fails the whole run with a clear message).
// Always ends with exactly one slash, so a name can be appended: `${TEST_FOLDER}MySecret`.
// Empty when the variable is missing: we do not throw at import time, so `--list` and the typecheck still work.
const rawFolder = (process.env.AKEYLESS_TEST_FOLDER || '').trim();
export const TEST_FOLDER = rawFolder ? rawFolder.replace(/\/*$/, '/') : '';

// The same folder as the list shows it (no trailing slash).
export const TEST_FOLDER_SHOWN = TEST_FOLDER.replace(/\/$/, '');

// Names of the lab objects, shared with the Python checks (repo root; in the container the root data folder is mounted at /data).
const names = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../data/lab-objects.json'), 'utf8'));

// Full paths of the existing lab objects = folder + name.
export const STATIC_SECRET_PATH = TEST_FOLDER + names.staticSecret;
export const DYNAMIC_SECRET_PATH = TEST_FOLDER + names.dynamicSecret;

// Preflight: fails loudly (names the variable only) when the folder is not set.
export function assertTestFolder(): void {
  if (!TEST_FOLDER) {
    throw new Error('AKEYLESS_TEST_FOLDER is not set. It is required: the folder of the test objects, for example "/Some/Folder" (set it in .env or as a CI variable).');
  }
}

// The name prefix of ALL test objects (UI and CLI): env AKEYLESS_TEST_PREFIX, else the default in data/static-secret-create.json.
// Only objects that start with it are ever created or deleted by the tests.
export const TEST_PREFIX = process.env.AKEYLESS_TEST_PREFIX || created.prefix;
