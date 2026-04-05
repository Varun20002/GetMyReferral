import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export function createServerClient(
  url: string,
  serviceRoleKey: string
): SupabaseClient<Database> {
  return createClient<Database>(url, serviceRoleKey, {
    db: { schema: 'public' },
    auth: { persistSession: false },
  });
}

export function createBrowserClient(
  url: string,
  anonKey: string
): SupabaseClient<Database> {
  return createClient<Database>(url, anonKey, {
    db: { schema: 'public' },
    auth: { persistSession: true },
  });
}

export function createAgentClient(
  url: string,
  anonKey: string,
  accessToken?: string
): SupabaseClient<Database> {
  return createClient<Database>(url, anonKey, {
    db: { schema: 'public' },
    auth: { persistSession: true },
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined,
  });
}
