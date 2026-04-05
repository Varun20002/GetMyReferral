import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { AGENT_PROFILE_DIR, BROWSER_PROFILE_DIR, AGENT_CONFIG_FILE } from '@gmr/shared';

export function getProfileDir(): string {
  return path.join(os.homedir(), AGENT_PROFILE_DIR, BROWSER_PROFILE_DIR);
}

export function getConfigDir(): string {
  return path.join(os.homedir(), AGENT_PROFILE_DIR);
}

export function getConfigPath(): string {
  return path.join(getConfigDir(), AGENT_CONFIG_FILE);
}

export interface AgentConfig {
  port: number;
  pid: number;
  chromePath: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  accessToken?: string;
  refreshToken?: string;
}

export function readConfig(): AgentConfig | null {
  const configPath = getConfigPath();
  if (!fs.existsSync(configPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  } catch {
    return null;
  }
}

export function writeConfig(config: Partial<AgentConfig>): void {
  const configDir = getConfigDir();
  fs.mkdirSync(configDir, { recursive: true });
  const existing = readConfig() ?? {};
  const merged = { ...existing, ...config };
  fs.writeFileSync(getConfigPath(), JSON.stringify(merged, null, 2));
}

export function profileExists(): boolean {
  return fs.existsSync(getProfileDir());
}
