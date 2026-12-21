import * as allure from 'allure-js-commons';

// Fills the Allure fields of one test in ONE call (the test body stays short).
// Never pass a secret here: description, labels and parameters are written into the report.
//
// Report tree (central, so no test sets it by itself):  2. UI  >  <area>  >  <group>
//   2. UI > Login > Functional: user restricted   (login + logout)
//   2. UI > Login > Functional: user builder
//   2. UI > Login > Negative                      (wrong key, runs once)
// parentSuite = the stage, suite = the area (feature), subSuite = group (+ user).
export async function describeTest(meta: {
  ids: string[]; // the test ids, for example ['B8-1.1', 'B8-1.5'] (shown as tags in the report)
  description: string;
  stage?: 'UI' | 'CLI'; // which report stage; default UI
  area: string; // 'Login'; later 'Navigation', 'Items', 'Gateway'
  kind: 'Functional' | 'Negative';
  story: string;
  user?: string; // the user (project) name; only for per-user tests
  severity?: 'critical' | 'normal' | 'minor';
  parameters?: Record<string, string>;
}) {
  for (const id of meta.ids) await allure.tag(id);
  await allure.description(meta.description);
  await allure.parentSuite(meta.stage === 'CLI' ? '3. CLI' : '2. UI');
  await allure.suite(meta.area);
  await allure.subSuite(meta.user ? `${meta.kind}: user ${meta.user}` : meta.kind);
  await allure.epic(meta.stage === 'CLI' ? 'Akeyless CLI' : 'Akeyless Gateway console');
  await allure.feature(meta.area);
  await allure.story(meta.story);
  await allure.severity(meta.severity ?? 'normal');
  const parameters = meta.user ? { user: meta.user, ...meta.parameters } : meta.parameters ?? {};
  for (const [name, value] of Object.entries(parameters)) await allure.parameter(name, value);
}
