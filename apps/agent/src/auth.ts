import { createClient } from '@supabase/supabase-js';
import { readConfig, writeConfig, getConfigDir } from './browser/profiles.js';
import fs from 'node:fs';
import path from 'node:path';

function getAuthFilePath(): string {
  const configDir = getConfigDir();
  fs.mkdirSync(configDir, { recursive: true });
  return path.join(configDir, 'auth.json');
}

function loadAuth(): { accessToken: string; refreshToken: string } | null {
  const authPath = getAuthFilePath();
  if (!fs.existsSync(authPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(authPath, 'utf-8'));
  } catch {
    return null;
  }
}

function saveAuth(accessToken: string, refreshToken: string): void {
  fs.writeFileSync(
    getAuthFilePath(),
    JSON.stringify({ accessToken, refreshToken }, null, 2)
  );
}

export async function authLogin(): Promise<void> {
  const supabaseUrl = process.env['GMR_SUPABASE_URL'] ?? process.env['NEXT_PUBLIC_SUPABASE_URL'];
  const supabaseKey = process.env['GMR_SUPABASE_ANON_KEY'] ?? process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'];

  if (!supabaseUrl || !supabaseKey) {
    console.error('Missing environment variables: GMR_SUPABASE_URL and GMR_SUPABASE_ANON_KEY');
    console.error('Set these in your shell or create a .env file in ~/.gmr/');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log('Enter your email:');
  const email = await readLine();
  console.log('Enter your password:');
  const password = await readLine();

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    console.error('Login failed:', error.message);
    process.exit(1);
  }

  saveAuth(data.session.access_token, data.session.refresh_token);
  writeConfig({ supabaseUrl, supabaseAnonKey: supabaseKey, accessToken: data.session.access_token, refreshToken: data.session.refresh_token });
  console.log(`Logged in as ${data.user.email}`);
}

export async function authLogout(): Promise<void> {
  const authPath = getAuthFilePath();
  if (fs.existsSync(authPath)) fs.unlinkSync(authPath);
  console.log('Logged out.');
}

export async function authStatus(): Promise<void> {
  const auth = loadAuth();
  if (!auth) {
    console.log('Not logged in. Run: gmr auth login');
    return;
  }
  console.log('Authenticated. Token saved locally.');
}

export function getStoredAuth() {
  return loadAuth();
}

function readLine(): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    stdin.resume();
    stdin.setEncoding('utf-8');
    stdin.once('data', (data: string) => {
      resolve(data.trim());
    });
  });
}
