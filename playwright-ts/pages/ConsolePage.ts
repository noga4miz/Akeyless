import { expect, Page } from '@playwright/test';
import { loc } from '../utils/locators';
import { step } from '../utils/steps';

// The frame around every console screen: side menu, top-right avatar menu, direct URLs.
// Used for Sign Out (B8-1.5) and the side-menu navigation (B20-2.1).
// The avatar menu shows the user's Access ID: every picture of it masks that line.
export class ConsolePage {
  constructor(private page: Page) {}

  private idLine() {
    return [loc(this.page, 'console.avatarMenuId')];
  }

  async openHomePageByUrl() {
    await step(this.page, 'Open /console/home directly by URL', async () => {
      await this.page.goto('/console/home');
    });
  }

  // Screens slide and fade in: wait until their animations have ended (the mask is drawn at the old position otherwise and
  // the first letters of a private value stay visible). Our own wait, because the page has no "finished" marker;
  // it ends by itself, it is not a sleep.
  private async waitForAnimations() {
    await this.page.evaluate(() =>
      Promise.allSettled(
        document
          .getAnimations()
          .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
          .map((a) => a.finished),
      ),
    );
  }

  async openAvatarMenu() {
    await step(this.page, 'Open the avatar menu (top right); the Access ID line is masked', async () => {
      await loc(this.page, 'console.avatarButton').click();
      await expect(loc(this.page, 'console.signOut')).toBeVisible();
      await this.waitForAnimations();
    }, this.idLine());
  }

  // Failure safety: Playwright saves a text snapshot of the page into the report when a test fails (error-context.md,
  // it cannot be switched off). With the avatar menu open that snapshot would contain the Access ID, so on a
  // failure the test moves to a blank page first. Not a report step: no picture is taken.
  async leaveAvatarMenuPage() {
    await this.page.goto('about:blank');
  }

  // Runs an action that shows the Access ID (or other private values). If it fails, the failure snapshot would contain
  // them, so the page is left first (see leaveAvatarMenuPage), then the error is rethrown. Like try/finally in Selenium.
  private async guarded<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      await this.leaveAvatarMenuPage();
      throw error;
    }
  }

  // Whole Sign Out action (guarded, see above).
  async signOutViaAvatarMenu() {
    await this.guarded(async () => {
      await this.openAvatarMenu();
      await this.signOut();
    });
  }

  // E2E-3 identity: the functions below return a private value (Access ID, Account ID) ONLY to the caller, in memory.
  // The value is never written to a step title, an attachment or a message. Every picture masks the fields that show it.

  // Reads the Access ID line of the open avatar menu (it looks like p-xxxx).
  async readAccessIdFromMenu(): Promise<string> {
    return this.guarded(async () => {
      let accessId = '';
      await step(this.page, 'Read the Access ID line of the avatar menu (kept in memory, masked)', async () => {
        accessId = (await loc(this.page, 'console.avatarMenuId').innerText()).trim();
      }, this.idLine());
      return accessId;
    });
  }

  // Opens "Show Sub Claims" from the open avatar menu and returns the value of one claim (for example client_unique_id).
  async openSubClaims(claim: string): Promise<string> {
    return this.guarded(async () => {
      let value = '';
      await step(this.page, `Open "Show Sub Claims" and read the claim ${claim} (value masked)`, async () => {
        await loc(this.page, 'console.menuItem', { name: 'Show Sub Claims' }).click();
        const keys = loc(this.page, 'console.claimKeys');
        const values = loc(this.page, 'console.claimValues');
        await expect(loc(this.page, 'console.subClaimsDialog')).toBeVisible();
        // The claims load after the dialog opens: wait until the first value box is filled.
        await expect(values.first()).not.toHaveValue('');
        const names = await keys.evaluateAll((boxes) => boxes.map((box) => (box as HTMLInputElement).value));
        const index = names.indexOf(claim);
        expect(index >= 0, `the Sub Claims dialog lists the claim ${claim}`).toBe(true);
        value = await values.nth(index).inputValue();
        await this.waitForAnimations();
      }, [...this.idLine(), loc(this.page, 'console.claimValues')]);
      return value;
    });
  }

  async closeDialog() {
    await this.guarded(async () => {
      await step(this.page, 'Close the dialog', async () => {
        await loc(this.page, 'console.dialogClose').click();
        await expect(loc(this.page, 'console.subClaimsDialog')).toBeHidden();
      }, this.idLine());
    });
  }

  // Clicks "Account Info" in the open avatar menu (page "Account Settings", read only: no edit icon is touched)
  // and returns the text of one box (for example "Account ID"). `maskedBoxes` = the boxes hidden in the picture
  // (account id, company, alias and the personal email).
  async openAccountInfo(readBox: string, maskedBoxes: string[]): Promise<string> {
    return this.guarded(async () => {
      let value = '';
      await step(this.page, `Open "Account Info" and read the box "${readBox}" (value masked)`, async () => {
        await loc(this.page, 'console.menuItem', { name: 'Account Info' }).click();
        await expect(loc(this.page, 'console.accountSettingsHeading')).toBeVisible();
        await this.waitForAnimations();
        value = await loc(this.page, 'console.accountBox', { name: readBox }).inputValue();
      }, [...this.idLine(), ...maskedBoxes.map((name) => loc(this.page, 'console.accountBox', { name }))]);
      return value;
    });
  }

  async signOut() {
    await step(this.page, 'Click Sign Out in the avatar menu', async () => {
      await loc(this.page, 'console.signOut').click();
      await expect(loc(this.page, 'login.accessKeyTab')).toBeVisible();
    });
  }

  // Click one link of the side menu and check where it leads: the URL and the page title (heading of the main area).
  async openMenuLink(link: string, url: string, title: string) {
    await step(this.page, `Click the side-menu link "${link}": URL ${url}, title "${title}"`, async () => {
      await loc(this.page, 'nav.link', { name: link }).click();
      await expect(this.page).toHaveURL(new RegExp(`${url}$`));
      await expect(loc(loc(this.page, 'page.main'), 'page.title', { title })).toBeVisible();
    });
  }
}
