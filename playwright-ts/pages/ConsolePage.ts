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

  async openAvatarMenu() {
    await step(this.page, 'Open the avatar menu (top right); the Access ID line is masked', async () => {
      await loc(this.page, 'console.avatarButton').click();
      await expect(loc(this.page, 'console.signOut')).toBeVisible();
      // The menu slides in: wait until its animation has ended (the mask is drawn at the old position otherwise).
      // Our own wait, because the page has no "finished" marker; it ends by itself, it is not a sleep.
      await loc(this.page, 'console.avatarMenuId').evaluate(() =>
        Promise.allSettled(
          document
            .getAnimations()
            .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
            .map((a) => a.finished),
        ),
      );
    }, this.idLine());
  }

  // Failure safety: Playwright saves a text snapshot of the page into the report when a test fails (error-context.md,
  // it cannot be switched off). With the avatar menu open that snapshot would contain the Access ID, so on a
  // failure the test moves to a blank page first. Not a report step: no picture is taken.
  async leaveAvatarMenuPage() {
    await this.page.goto('about:blank');
  }

  // Whole Sign Out action. If a step fails with the menu open, the failure snapshot would contain the Access ID,
  // so the page is left first (see leaveAvatarMenuPage), then the error is rethrown.
  async signOutViaAvatarMenu() {
    try {
      await this.openAvatarMenu();
      await this.signOut();
    } catch (error) {
      await this.leaveAvatarMenuPage();
      throw error;
    }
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
