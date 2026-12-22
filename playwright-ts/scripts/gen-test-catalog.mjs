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
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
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
let playwrightRuns = 0; // every test Playwright would run (parameterized and per-user runs, plus login setups)
let setupRuns = 0; // the login setups (one per user), they are runs but not catalog rows
const walk = (suite) => {
  for (const s of suite.suites ?? []) walk(s);
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      playwrightRuns++;
      if (t.projectName.endsWith('-setup')) setupRuns++;
      if (t.projectName.endsWith('-setup')) continue; // login setup is not a test case
      const id = spec.title.match(/^([A-Z0-9][\w.-]*(?:, [A-Z0-9][\w.-]*)*)/)?.[1] ?? '';
      const row = rows.get(spec.title) ?? { id, file: spec.file, users: new Set() };
      row.users.add(userOfProject(t.projectName, id));
      rows.set(spec.title, row);
    }
  }
};
report.suites.forEach(walk);

// PDF requirement per test id: the mapping is data/pdf-requirements.json (keys = test IDs; "_comment" is not an ID). Listed = required.
const pdf = JSON.parse(readFileSync(path.join(root, 'playwright-ts/data/pdf-requirements.json'), 'utf8'));
const origin = (id) => (id.split(', ').some((one) => Object.hasOwn(pdf, one) && !one.startsWith('_')) ? 'Required by the PDF' : 'Added by us');

const order = ['restricted', 'builder'];
const users = (set) => [...set].sort((a, b) => order.indexOf(a) - order.indexOf(b)).join(', ');
const lines = [...rows.entries()].map(([title, r]) => `| ${r.id} | ${title.slice(r.id.length).trim().replaceAll('|', '/')} | \`${r.file}\` | ${users(r.users)} | ${origin(r.id)} |`);

// pytest checks (checks/ folder): counted with "pytest --collect-only" (nothing is run). Python comes from PYTEST_PYTHON,
// else the lab venv, else python3; if pytest cannot collect, the count is left out instead of guessed.
const venvPython = path.join(root, 'dynamic-secret/.venv/bin/python');
const python = process.env.PYTEST_PYTHON ?? (existsSync(venvPython) ? venvPython : 'python3');
let pytestCount = null;
try {
  const collected = execFileSync(python, ['-m', 'pytest', 'checks', '--collect-only', '-q', '-p', 'no:cacheprovider'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  pytestCount = Number(collected.match(/(\d+) tests? collected/)?.[1]);
} catch {
  pytestCount = null;
}
const total = Number.isInteger(pytestCount) ? playwrightRuns + pytestCount : null;
const countsNote = `> **How to read the numbers.** Different places show different counts; they all come from the same code:
> - **${rows.size} catalog rows** = test cases, the table below (a test that runs for both users is one row).
> - **${playwrightRuns} Playwright results** = the rows, plus the repeated runs (one run per user or per data row), plus the ${setupRuns} login setups (they log in, they are not test cases).
> - **${Number.isInteger(pytestCount) ? pytestCount : '?'} pytest checks** = the environment checks in \`checks/\` (not listed in the table; counted with \`pytest --collect-only\`${Number.isInteger(pytestCount) ? '' : ', not available when this file was generated'}).
> - **${total ?? '?'} in total** = Playwright results + pytest checks.
> - Which tests run in CI and which only locally is not known to this generator, so it is not shown here.
`;

const md = `# Test catalog

GENERATED FILE, do not edit by hand. Regenerate with \`npm run catalog\` (in \`playwright-ts/\`); source: \`playwright-ts/scripts/gen-test-catalog.mjs\`.

${countsNote}
It lists every test Playwright knows (\`playwright test --list\`): ${rows.size} rows (a data-driven test is one row per data row). The login setup is not listed.

Title format: \`<ID> <Area>: <what is checked>\`. Users: \`restricted\` = the read-only reader key, \`builder\` = the key that may create and delete.
"GATE-CLI" is a gate: the E2E tests start only if this one CLI login test passes.

| ID | What it checks | File | User | Origin |
|---|---|---|---|---|
${lines.join('\n')}
`;
writeFileSync(path.join(root, 'docs/test-catalog.md'), md);
console.log(`docs/test-catalog.md written: ${rows.size} rows, ${playwrightRuns} Playwright results, ${pytestCount ?? '?'} pytest checks`);
