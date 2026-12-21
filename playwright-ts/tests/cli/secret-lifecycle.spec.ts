import { test } from '@playwright/test';
import commands from '../../data/cli-commands.json';
import { describeTest } from '../../utils/allure-meta';
import { cliReady, requireCli, runCli } from '../../utils/cli';
import { CliCase, runRow } from '../../utils/cli-case';
import { TEST_FOLDER, TEST_PREFIX } from '../../utils/test-folder';

// B19.7: the builder creates a Static Secret with the CLI, reads it, deletes it, and sees it gone. REAL WRITE, approved only for the
// object this test creates itself (<prefix><ts>). The steps are rows in data/cli-commands.json ("lifecycle");
// the "finally" deletes the name again if the test stopped before its own delete step (a failed delete of a missing name is harmless).
const lifecycle = commands.lifecycle as { id: string; title: string; steps: CliCase[] };

test(`${lifecycle.id} CLI Items: ${lifecycle.title}`, async () => {
  const ts = Date.now();
  await describeTest({
    ids: [lifecycle.id],
    description: 'The builder profile runs create-secret (fake value), get-secret-value (12 characters, value never shown), delete-item, and get-secret-value again (404 NotFound). The secret is deleted even when a step fails.',
    stage: 'CLI',
    area: 'Items',
    kind: 'Functional',
    story: 'CLI secret lifecycle',
    user: 'builder',
  });
  requireCli('builder');

  try {
    for (const step of lifecycle.steps) await runRow(step, ts, `Step: ${step.title}`);
  } finally {
    if (cliReady('builder')) runCli(['delete-item', '--name', `${TEST_FOLDER}${TEST_PREFIX}${ts}`], 'builder');
  }
});
