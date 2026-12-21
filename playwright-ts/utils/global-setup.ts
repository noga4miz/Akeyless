import { linkProfiles } from './cli';

// Playwright globalSetup: runs once before all tests. The function it returns is run once after all tests (the teardown).
export default async function globalSetup() {
  return linkProfiles();
}
