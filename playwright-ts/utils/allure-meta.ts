import * as allure from 'allure-js-commons';

// Fills the Allure fields of one test in ONE call (the test body stays short).
// Never pass a secret here: description, labels and parameters are written into the report.
export async function describeTest(meta: {
  id: string; // the B8 test id, for example 'B8-1.1' (shown as a tag in the report)
  description: string;
  feature: string;
  story: string;
  severity?: 'critical' | 'normal' | 'minor';
  parameters?: Record<string, string>;
}) {
  await allure.tag(meta.id);
  await allure.description(meta.description);
  await allure.epic('Akeyless Gateway console');
  await allure.feature(meta.feature);
  await allure.story(meta.story);
  await allure.severity(meta.severity ?? 'normal');
  for (const [name, value] of Object.entries(meta.parameters ?? {})) await allure.parameter(name, value);
}
