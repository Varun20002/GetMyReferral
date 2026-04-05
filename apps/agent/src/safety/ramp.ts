import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@gmr/db';
import { RAMP_UP_SCHEDULE, SAFETY_THRESHOLDS } from '@gmr/shared';

export class RampManager {
  private supabase: SupabaseClient<Database>;
  private userId: string;

  constructor(supabase: SupabaseClient<Database>, userId: string) {
    this.supabase = supabase;
    this.userId = userId;
  }

  async getEffectiveLimits(): Promise<{ connections_per_day: number; messages_per_day: number }> {
    const { data: stats } = await this.supabase
      .from('daily_stats')
      .select('stat_date')
      .eq('user_id', this.userId)
      .order('stat_date', { ascending: true })
      .limit(1);

    if (!stats?.length) {
      return RAMP_UP_SCHEDULE[0];
    }

    const firstDate = new Date(stats[0].stat_date);
    const now = new Date();
    const weeksSinceStart = Math.floor((now.getTime() - firstDate.getTime()) / (7 * 24 * 60 * 60 * 1000));

    const schedule = RAMP_UP_SCHEDULE.find((s) => s.week > weeksSinceStart) ?? RAMP_UP_SCHEDULE[RAMP_UP_SCHEDULE.length - 1];
    return {
      connections_per_day: schedule.connections_per_day,
      messages_per_day: schedule.messages_per_day,
    };
  }

  async checkDailyIncrease(): Promise<{ safe: boolean; reason?: string }> {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const { data: todayData } = await this.supabase
      .from('daily_stats')
      .select('connections_sent, messages_sent')
      .eq('user_id', this.userId)
      .eq('stat_date', today)
      .single();

    const { data: yesterdayData } = await this.supabase
      .from('daily_stats')
      .select('connections_sent, messages_sent')
      .eq('user_id', this.userId)
      .eq('stat_date', yesterdayStr)
      .single();

    if (!yesterdayData) return { safe: true };

    const todayTotal = (todayData?.connections_sent ?? 0) + (todayData?.messages_sent ?? 0);
    const yesterdayTotal = yesterdayData.connections_sent + yesterdayData.messages_sent;

    if (yesterdayTotal === 0) return { safe: true };

    const increaseRatio = (todayTotal - yesterdayTotal) / yesterdayTotal;
    if (increaseRatio > SAFETY_THRESHOLDS.max_daily_increase_percent) {
      return { safe: false, reason: `Daily activity increased by ${Math.round(increaseRatio * 100)}% (max ${SAFETY_THRESHOLDS.max_daily_increase_percent * 100}%)` };
    }

    return { safe: true };
  }
}
