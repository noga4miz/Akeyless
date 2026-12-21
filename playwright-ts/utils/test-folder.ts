import created from '../data/static-secret-create.json';

// The folder of ALL test objects (UI and CLI tests): env AKEYLESS_TEST_FOLDER, else the default in data/static-secret-create.json.
// Always ends with exactly one slash, so a name can be appended: `${TEST_FOLDER}MySecret`.
export const TEST_FOLDER = (process.env.AKEYLESS_TEST_FOLDER || created.location).replace(/\/*$/, '/');

// The same folder as the list shows it (no trailing slash).
export const TEST_FOLDER_SHOWN = TEST_FOLDER.replace(/\/$/, '');
