import type { Page } from 'playwright';
import { randomDelay } from './jitter.js';

const NATURAL_URLS = [
  'https://www.linkedin.com/feed/',
  'https://www.linkedin.com/notifications/',
  'https://www.linkedin.com/mynetwork/',
];

export async function naturalNavigation(page: Page): Promise<void> {
  const url = NATURAL_URLS[Math.floor(Math.random() * NATURAL_URLS.length)];
  await page.goto(url, { waitUntil: 'domcontentloaded' });

  // Random scroll
  const scrollAmount = Math.floor(Math.random() * 3) + 1;
  for (let i = 0; i < scrollAmount; i++) {
    await page.mouse.wheel(0, Math.floor(Math.random() * 500) + 200);
    await randomDelay(1000, 3000);
  }

  await randomDelay(2000, 5000);
}

export async function scrollPage(page: Page, times = 3): Promise<void> {
  for (let i = 0; i < times; i++) {
    await page.mouse.wheel(0, Math.floor(Math.random() * 400) + 200);
    await randomDelay(800, 2000);
  }
}
