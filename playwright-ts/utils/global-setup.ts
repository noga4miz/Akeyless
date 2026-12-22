import { assertCliInstalled, linkProfiles } from './cli';
import { assertTestFolder } from './test-folder';

// CLI profiles every run needs (files <name>.toml): reader = the restricted user, builder = the builder user.
const REQUIRED_PROFILES = ['reader', 'builder'];

// Playwright globalSetup: runs once before all tests. The function it returns is run once after all tests (the teardown).
// Step 1 links the profiles, step 2 is the preflight: no CLI or no profile = the whole run fails here (no test is skipped).
export default async function globalSetup() {
  assertTestFolder(); // first: no folder = fail before anything is linked
  const undo = linkProfiles();
  try {
    assertCliInstalled(REQUIRED_PROFILES);
  } catch (e) {
    undo(); // the teardown is not run when globalSetup throws, so remove the links now
    throw e;
  }
  return undo;
}
