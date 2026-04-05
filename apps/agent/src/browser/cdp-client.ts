import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';

async function waitForDebugPort(port: number, timeoutMs = 15000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return;
    } catch { /* not ready yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Chrome debug port ${port} did not become available within ${timeoutMs}ms`);
}

export async function connectToBrowser(port: number): Promise<{
  browser: Browser;
  context: BrowserContext;
  page: Page;
}> {
  await waitForDebugPort(port);

  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  const context = browser.contexts()[0] ?? await browser.newContext();
  const page = context.pages()[0] ?? await context.newPage();

  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });

  return { browser, context, page };
}
