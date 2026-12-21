import { test } from '@playwright/test';
import commands from '../../data/cli-commands.json';
import { cliReady, runCliStep } from '../../utils/cli';
import { CliCase, runCase } from '../../utils/cli-case';
import { TEST_FOLDER, TEST_PREFIX } from '../../utils/test-folder';

// B19.6: the read-only (reader) profile must be refused when it writes. Nothing is created. Safety net: if the refusal
// does NOT happen (the create succeeds), the test fails, and the "finally" deletes that item with the builder profile.
// The rows are in data/cli-commands.json ("permissions"); the name <prefix><ts> uses the same prefix as the UI tests.
for (const c of commands.permissions as CliCase[]) {
  test(`${c.id} CLI ${c.area}: ${c.title}`, async () => {
    const ts = Date.now();
    try {
      await runCase(c, ts);
    } finally {
      if (cliReady('builder')) {
        // Deleting a name that does not exist just returns an error: harmless. The result is not asserted.
        await runCliStep('Cleanup: delete the test name with the builder profile (it should not exist)', ['delete-item', '--name', `${TEST_FOLDER}${TEST_PREFIX}${ts}`], 'nothing to delete (exit code 1 is fine)', 'builder');
      }
    }
  });
}
