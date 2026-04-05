import type { Page } from 'playwright';

export async function stripAutomationTraces(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });

    // Remove automation-related properties
    const props = [
      'domAutomation',
      'domAutomationController',
    ];
    for (const prop of props) {
      delete (window as unknown as Record<string, unknown>)[prop];
    }
  });
}
