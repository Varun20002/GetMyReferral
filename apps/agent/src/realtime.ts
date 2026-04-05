import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@gmr/db';
import { HEARTBEAT_INTERVAL_MS } from '@gmr/shared';

export class RealtimeManager {
  private supabase: SupabaseClient<Database>;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private lastPong = Date.now();
  private onDisconnect?: () => void;

  constructor(supabase: SupabaseClient<Database>, onDisconnect?: () => void) {
    this.supabase = supabase;
    this.onDisconnect = onDisconnect;
  }

  startHeartbeat(): void {
    this.lastPong = Date.now();
    this.pingTimer = setInterval(() => {
      const elapsed = Date.now() - this.lastPong;
      if (elapsed > HEARTBEAT_INTERVAL_MS + 10_000) {
        console.warn('Realtime connection may be stale. Reconnecting...');
        this.onDisconnect?.();
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  recordPong(): void {
    this.lastPong = Date.now();
  }

  stop(): void {
    if (this.pingTimer) clearInterval(this.pingTimer);
  }
}
