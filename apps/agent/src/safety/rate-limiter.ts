import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@gmr/db';
import { RATE_LIMITS } from '@gmr/shared';

type AccountTier = 'free' | 'premium';

export class RateLimiter {
  private supabase: SupabaseClient<Database>;
  private userId: string;
  private tier: AccountTier;

  constructor(supabase: SupabaseClient<Database>, userId: string, tier: AccountTier = 'free') {
    this.supabase = supabase;
    this.userId = userId;
    this.tier = tier;
  }

  async canSendConnection(): Promise<{ allowed: boolean; reason?: string }> {
    const limits = RATE_LIMITS[this.tier];
    const today = new Date().toISOString().split('T')[0];

    // Check daily limit
    const { data: todayStats } = await this.supabase
      .from('daily_stats')
      .select('connections_sent')
      .eq('user_id', this.userId)
      .eq('stat_date', today)
      .single();

    const dailySent = todayStats?.connections_sent ?? 0;
    if (dailySent >= limits.connections_per_day) {
      return { allowed: false, reason: `Daily connection limit reached (${dailySent}/${limits.connections_per_day})` };
    }

    // Check weekly limit
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const { data: weekStats } = await this.supabase
      .from('daily_stats')
      .select('connections_sent')
      .eq('user_id', this.userId)
      .gte('stat_date', weekAgo.toISOString().split('T')[0]);

    const weeklySent = (weekStats ?? []).reduce((sum, s) => sum + s.connections_sent, 0);
    if (weeklySent >= limits.connections_per_week) {
      return { allowed: false, reason: `Weekly connection limit reached (${weeklySent}/${limits.connections_per_week})` };
    }

    return { allowed: true };
  }

  async canSendMessage(): Promise<{ allowed: boolean; reason?: string }> {
    const limits = RATE_LIMITS[this.tier];
    const today = new Date().toISOString().split('T')[0];

    const { data: todayStats } = await this.supabase
      .from('daily_stats')
      .select('messages_sent')
      .eq('user_id', this.userId)
      .eq('stat_date', today)
      .single();

    const sent = todayStats?.messages_sent ?? 0;
    if (sent >= limits.messages_per_day) {
      return { allowed: false, reason: `Daily message limit reached (${sent}/${limits.messages_per_day})` };
    }

    return { allowed: true };
  }

  async canSendFollowUp(): Promise<{ allowed: boolean; reason?: string }> {
    const limits = RATE_LIMITS[this.tier];
    const today = new Date().toISOString().split('T')[0];

    const { data: todayStats } = await this.supabase
      .from('daily_stats')
      .select('follow_ups_sent')
      .eq('user_id', this.userId)
      .eq('stat_date', today)
      .single();

    const sent = todayStats?.follow_ups_sent ?? 0;
    if (sent >= limits.follow_ups_per_day) {
      return { allowed: false, reason: `Daily follow-up limit reached (${sent}/${limits.follow_ups_per_day})` };
    }

    return { allowed: true };
  }

  async incrementDaily(field: 'connections_sent' | 'messages_sent' | 'follow_ups_sent' | 'profile_views' | 'jobs_scanned'): Promise<void> {
    const today = new Date().toISOString().split('T')[0];

    const { data: existing } = await this.supabase
      .from('daily_stats')
      .select('id, ' + field)
      .eq('user_id', this.userId)
      .eq('stat_date', today)
      .single();

    if (existing && typeof existing === 'object' && 'id' in existing) {
      const current = Number((existing as Record<string, unknown>)[field]) || 0;
      await this.supabase
        .from('daily_stats')
        .update({ [field]: current + 1 })
        .eq('id', (existing as { id: string }).id);
    } else {
      await this.supabase
        .from('daily_stats')
        .insert({ user_id: this.userId, stat_date: today, [field]: 1 });
    }
  }
}
