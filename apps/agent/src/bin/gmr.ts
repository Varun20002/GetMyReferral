#!/usr/bin/env node
import { program } from 'commander';
import { authLogin, authLogout, authStatus } from '../auth.js';
import { startAgent } from '../cli.js';

const nodeVersion = parseInt(process.versions.node.split('.')[0], 10);
if (nodeVersion < 20) {
  console.error(
    `Error: GetMyReferral requires Node.js 20 or higher. You have v${process.versions.node}.\n` +
    'Install the latest LTS from https://nodejs.org'
  );
  process.exit(1);
}

program
  .name('gmr')
  .description('GetMyReferral - Career Acceleration Agent')
  .version('0.1.0');

const auth = program.command('auth').description('Authentication commands');

auth
  .command('login')
  .description('Log in to GetMyReferral')
  .action(authLogin);

auth
  .command('logout')
  .description('Log out of GetMyReferral')
  .action(authLogout);

auth
  .command('status')
  .description('Check auth status')
  .action(authStatus);

const agent = program.command('agent').description('Agent commands');

agent
  .command('start')
  .description('Start the agent (launches Chrome, connects via CDP)')
  .option('--headless', 'Run in headless mode (not recommended)')
  .action(startAgent);

program.parse();
