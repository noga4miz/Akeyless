import { test } from '@playwright/test';
import commands from '../../data/cli-commands.json';
import { CliCase, runCase } from '../../utils/cli-case';

// B19.3 - B19.5: reading items with the read-only (reader) profile: list, describe, permissions, value, missing item.
// Only the rows differ (data/cli-commands.json, "itemsRead"); the logic is in utils/cli-case.ts.
for (const c of commands.itemsRead as CliCase[]) {
  test(`${c.id} CLI ${c.area}: ${c.title}`, async () => {
    await runCase(c);
  });
}
