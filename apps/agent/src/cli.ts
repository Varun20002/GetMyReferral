import { launchChrome } from './browser/launcher.js';
import { connectToBrowser } from './browser/cdp-client.js';
import { stripAutomationTraces } from './browser/cleanup.js';
import { readConfig, writeConfig } from './browser/profiles.js';
import { getStoredAuth } from './auth.js';
import { createAgentClient } from '@gmr/db';
import { TaskRunner } from './task-runner.js';

export async function startAgent(options: { headless?: boolean } = {}): Promise<void> {
  console.log('GetMyReferral Agent v0.1.0');
  console.log('─'.repeat(40));

  // Check auth
  const auth = getStoredAuth();
  const config = readConfig();

  if (!auth || !config?.supabaseUrl || !config?.supabaseAnonKey) {
    console.error('Not authenticated. Run: gmr auth login');
    process.exit(1);
  }

  // Launch Chrome
  console.log('Launching Chrome with persistent profile...');
  const { port } = await launchChrome();
  console.log(`Chrome launched on CDP port ${port}`);

  // Connect via CDP
  console.log('Connecting via CDP...');
  const { browser, context, page } = await connectToBrowser(port);
  await stripAutomationTraces(page);
  console.log('Connected to Chrome via CDP');

  // Check if LinkedIn session exists
  const currentUrl = page.url();
  if (currentUrl === 'about:blank' || currentUrl === 'chrome://newtab/') {
    console.log('');
    console.log('First time setup: Please log into LinkedIn in the Chrome window.');
    console.log('Navigate to https://www.linkedin.com and sign in.');
    console.log('The agent will wait for you to complete login...');
    await page.goto('https://www.linkedin.com');
  }

  // Create Supabase client
  const supabase = createAgentClient(
    config.supabaseUrl,
    config.supabaseAnonKey,
    auth.accessToken
  );

  // Start task runner
  const runner = new TaskRunner(supabase, { browser, context, page });
  console.log('');
  console.log('Agent is running. Waiting for tasks...');
  console.log('Press Ctrl+C to stop.');

  await runner.start();

  process.on('SIGINT', async () => {
    console.log('\nShutting down agent...');
    await runner.stop();
    await browser.close();
    process.exit(0);
  });
}
