import * as allure from 'allure-js-commons';
import connections from '../data/connections.json';
import pdfRequirements from '../data/pdf-requirements.json';

// Fills the Allure fields of one test in ONE call (the test body stays short).
// Never pass a secret here: description, labels and parameters are written into the report.
//
// Report tree (central, so no test sets it by itself):  2. UI  >  <area>  >  <group>
//   2. UI > Login > Functional: user restricted   (login + logout)
//   2. UI > Login > Functional: user builder
//   2. UI > Login > Negative                      (wrong key, runs once)
// parentSuite = the stage, suite = the area (feature), subSuite = group (+ user).
// Report tree names per stage.
const STAGES = {
  UI: { parentSuite: '2. UI', epic: 'Akeyless Gateway console' },
  CLI: { parentSuite: '3. CLI', epic: 'Akeyless CLI' },
  E2E: { parentSuite: '4. E2E', epic: 'Akeyless end-to-end' },
  API: { parentSuite: '5. API', epic: 'Akeyless REST API' },
};

export async function describeTest(meta: {
  ids: string[]; // the test ids, for example ['B8-1.1', 'B8-1.5'] (shown as tags in the report)
  description: string;
  stage?: 'UI' | 'CLI' | 'E2E' | 'API'; // which report stage; default UI
  area: string; // 'Login'; later 'Navigation', 'Items', 'Gateway'
  kind: 'Functional' | 'Negative';
  story: string;
  user?: string; // the user (project) name; only for per-user tests
  severity?: 'critical' | 'normal' | 'minor';
  parameters?: Record<string, string>;
}) {
  for (const id of meta.ids) await allure.tag(id);
  // Requirement label (the one mechanism): a test is 'Required by the PDF' if any of its ids is in data/pdf-requirements.json,
  // otherwise 'Added by us'. Shown as the Allure label 'requirement', a tag, and the first line of the description.
  const pdfLines = (meta.ids as string[]).map((id) => (pdfRequirements as Record<string, string>)[id]).filter(Boolean);
  const requirement = pdfLines.length > 0 ? 'Required by the PDF' : 'Added by us';
  await allure.label('requirement', requirement);
  await allure.tag(requirement);
  await allure.description(`${requirement}${pdfLines.length > 0 ? ` (${pdfLines[0]})` : ''}\n\n${meta.description}`);
  await allure.parentSuite(STAGES[meta.stage ?? 'UI'].parentSuite);
  await allure.suite(meta.area);
  await allure.subSuite(meta.user ? `${meta.kind}: user ${meta.user}` : meta.kind);
  await allure.epic(STAGES[meta.stage ?? 'UI'].epic);
  await allure.feature(meta.area);
  await allure.story(meta.story);
  await allure.severity(meta.severity ?? 'normal');
  // Where this stage connects (data/connections.json, the one place): local Gateway console and/or Akeyless cloud API.
  const connectsTo = { 'connects to': connections[meta.stage ?? 'UI'] };
  const parameters = { ...(meta.user ? { user: meta.user } : {}), ...connectsTo, ...meta.parameters };
  for (const [name, value] of Object.entries(parameters)) await allure.parameter(name, value);
}
