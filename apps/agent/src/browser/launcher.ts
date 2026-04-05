import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import { findChromePath } from './chrome-finder.js';
import { CDP_PORTS, AGENT_PROFILE_DIR, BROWSER_PROFILE_DIR } from '@gmr/shared';

function getProfileDir(): string {
  return path.join(os.homedir(), AGENT_PROFILE_DIR, BROWSER_PROFILE_DIR);
}

function getDefaultChromeProfileDir(): string {
  if (process.platform === 'win32') {
    return path.join(process.env['LOCALAPPDATA'] ?? '', 'Google', 'Chrome', 'User Data');
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'Google', 'Chrome');
  }
  return path.join(os.homedir(), '.config', 'google-chrome');
}

async function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close();
      resolve(true);
    });
    server.listen(port, '127.0.0.1');
  });
}

export async function findAvailablePort(): Promise<number> {
  for (const port of CDP_PORTS) {
    if (await isPortAvailable(port)) return port;
  }
  throw new Error(
    `All CDP ports (${CDP_PORTS[0]}-${CDP_PORTS[CDP_PORTS.length - 1]}) are in use. Close other Chrome debugging instances.`
  );
}

export async function launchChrome(): Promise<{ process: ChildProcess; port: number }> {
  const chromePath = findChromePath();
  const profileDir = getProfileDir();
  const defaultDir = getDefaultChromeProfileDir();

  if (path.resolve(profileDir) === path.resolve(defaultDir)) {
    throw new Error(
      'Profile directory cannot be the default Chrome profile. Using ~/.gmr/browser-profile instead.'
    );
  }

  fs.mkdirSync(profileDir, { recursive: true });

  const port = await findAvailablePort();

  const chromeProcess = spawn(
    chromePath,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
    ],
    {
      stdio: 'ignore',
      detached: process.platform !== 'win32',
      shell: false,
    }
  );

  chromeProcess.unref();

  // Save port to config
  const configDir = path.join(os.homedir(), AGENT_PROFILE_DIR);
  fs.writeFileSync(
    path.join(configDir, 'agent.json'),
    JSON.stringify({ port, pid: chromeProcess.pid, chromePath }, null, 2)
  );

  return { process: chromeProcess, port };
}
