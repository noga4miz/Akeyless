// Writes docs/test-catalog.md from the code, so the catalog can never go out of date by hand.
// Run:  npm run catalog        (from playwright-ts/)
//
// How it works (3 steps):
//  1. "npx playwright test --list --reporter=json" asks Playwright for every test and the projects it runs in (nothing is run).
//  2. The user of a test comes from its project name (restricted-pages, builder-identity, e2e = builder, ...). CLI tests have no
//     browser project per user, so their profile is read from data/cli-commands.json ("reader" = the restricted user).
//  3. Rows with the same title are merged (a test that runs once per user becomes one row listing both users).
// "What it checks" is the test title: titles are written as "<ID> <Area>: <what is checked>" (see the test files).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const out = execFileSync('npx', ['playwright', 'test', '--list', '--reporter=json'], { cwd: path.join(root, 'playwright-ts'), encoding: 'utf8', maxBuffer: 50e6 });
const report = JSON.parse(out);

// CLI profile per test id (the CLI projects are not per user).
const cli = JSON.parse(readFileSync(path.join(root, 'playwright-ts/data/cli-commands.json'), 'utf8'));
const cliUser = {};
const profileName = (p) => (p === 'reader' ? 'restricted' : p);
for (const c of [...cli.itemsRead, ...cli.permissions, cli.lifecycle.steps[0]]) cliUser[c.id] = profileName(c.profile);
for (const c of cli.auth) cliUser[c.id] = profileName(c.user);

const userOfProject = (project, id) => {
  if (project === 'e2e' || project === 'cli-canary') return 'builder';
  if (project === 'api') return 'restricted'; // REST API tests use the reader key (no browser project per user)
  if (project === 'negative') return 'none (no login)';
  if (project === 'cli') return cliUser[id] ?? '?';
  return project.split('-')[0]; // restricted-pages -> restricted
};

const rows = new Map(); // title -> { id, file, users:Set, project }
const walk = (suite) => {
  for (const s of suite.suites ?? []) walk(s);
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      if (t.projectName.endsWith('-setup')) continue; // login setup is not a test case
      const id = spec.title.match(/^([A-Z0-9][\w.-]*(?:, [A-Z0-9][\w.-]*)*)/)?.[1] ?? '';
      const row = rows.get(spec.title) ?? { id, file: spec.file, users: new Set() };
      row.users.add(userOfProject(t.projectName, id));
      rows.set(spec.title, row);
    }
  }
};
report.suites.forEach(walk);

const order = ['restricted', 'builder'];
const users = (set) => [...set].sort((a, b) => order.indexOf(a) - order.indexOf(b)).join(', ');
const lines = [...rows.entries()].map(([title, r]) => `| ${r.id} | ${title.slice(r.id.length).trim().replaceAll('|', '/')} | \`${r.file}\` | ${users(r.users)} |`);

const md = `# Test catalog

GENERATED FILE, do not edit by hand. Regenerate with \`npm run catalog\` (in \`playwright-ts/\`); source: \`playwright-ts/scripts/gen-test-catalog.mjs\`.
It lists every test Playwright knows (\`playwright test --list\`): ${rows.size} rows (a data-driven test is one row per data row). The login setup is not listed.

Title format: \`<ID> <Area>: <what is checked>\`. Users: \`restricted\` = the read-only reader key, \`builder\` = the key that may create and delete.
"GATE-CLI" is a gate: the E2E tests start only if this one CLI login test passes.

| ID | What it checks | File | User |
|---|---|---|---|
${lines.join('\n')}
`;
writeFileSync(path.join(root, 'docs/test-catalog.md'), md);
console.log(`docs/test-catalog.md written: ${rows.size} rows`);
