import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

export function findChromePath(): string {
  if (process.platform === 'win32') {
    const paths = [
      path.join(process.env['LOCALAPPDATA'] ?? '', 'Google/Chrome/Application/chrome.exe'),
      path.join(process.env['PROGRAMFILES'] ?? '', 'Google/Chrome/Application/chrome.exe'),
      path.join(process.env['PROGRAMFILES(X86)'] ?? '', 'Google/Chrome/Application/chrome.exe'),
      path.join(process.env['LOCALAPPDATA'] ?? '', 'BraveSoftware/Brave-Browser/Application/brave.exe'),
      path.join(process.env['PROGRAMFILES'] ?? '', 'BraveSoftware/Brave-Browser/Application/brave.exe'),
      path.join(process.env['PROGRAMFILES(X86)'] ?? '', 'Microsoft/Edge/Application/msedge.exe'),
      path.join(process.env['PROGRAMFILES'] ?? '', 'Microsoft/Edge/Application/msedge.exe'),
    ];
    const found = paths.find((p) => fs.existsSync(p));
    if (found) return found;
    throw new Error(
      'Chrome/Brave/Edge not found. Install Chrome from https://www.google.com/chrome/'
    );
  }

  if (process.platform === 'darwin') {
    const paths = [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ];
    const found = paths.find((p) => fs.existsSync(p));
    if (found) return found;
    throw new Error(
      'Chrome/Brave/Edge not found. Install Chrome from https://www.google.com/chrome/'
    );
  }

  // Linux
  const cmds = ['google-chrome', 'google-chrome-stable', 'brave-browser', 'chromium-browser', 'microsoft-edge'];
  for (const cmd of cmds) {
    try {
      const result = execSync(`which ${cmd}`, { encoding: 'utf-8' }).trim();
      if (result) return result;
    } catch { /* not found, try next */ }
  }
  throw new Error(
    'Chrome/Brave/Edge not found. Install Chrome: sudo apt install google-chrome-stable'
  );
}
