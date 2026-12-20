import type { Locator, Page } from '@playwright/test';
import data from '../locators/locators.json';

// Locators live in ONE place: locators/locators.json (like keeping XPaths in a JSON file in Selenium).
// If the UI changes, you edit the JSON; page objects and tests stay the same.
//   loc(page, 'items.newButton')
//   loc(page, 'items.deleteButton', { name: 'foo' })   // "{name}" placeholders are filled from vars
export interface LocatorEntry {
  by: 'role' | 'label' | 'placeholder' | 'text' | 'testid' | 'css' | 'xpath';
  role?: Parameters<Page['getByRole']>[0]; name?: string; text?: string; id?: string; selector?: string; exact?: boolean;
}
type Root = Pick<Page, 'getByRole' | 'getByLabel' | 'getByPlaceholder' | 'getByText' | 'getByTestId' | 'locator'>;

export const entries = data as unknown as Record<string, Record<string, LocatorEntry>>;

export function loc(root: Root, key: string, vars: Record<string, string> = {}): Locator {
  const [group, name] = key.split('.');
  const e = entries[group]?.[name];
  if (!e) throw new Error(`Unknown locator key "${key}" (see locators/locators.json)`);
  const fill = (s?: string) =>
    (s ?? '').replace(/\{(\w+)\}/g, (_, k) => {
      if (!(k in vars)) throw new Error(`Locator "${key}" needs variable {${k}}`);
      return vars[k];
    });
  switch (e.by) {
    // role is required when by is 'role'
    case 'role': return root.getByRole(e.role!, e.name ? { name: fill(e.name), exact: e.exact } : undefined);
    case 'label': return root.getByLabel(fill(e.text), { exact: e.exact });
    case 'placeholder': return root.getByPlaceholder(fill(e.text), { exact: e.exact });
    case 'text': return root.getByText(fill(e.text), { exact: e.exact });
    case 'testid': return root.getByTestId(fill(e.id));
    case 'css': return root.locator(fill(e.selector));
    case 'xpath': return root.locator(`xpath=${fill(e.selector)}`);
  }
}
