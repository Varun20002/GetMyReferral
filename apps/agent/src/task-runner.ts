import type { SupabaseClient } from '@supabase/supabase-js';
import type { Browser, BrowserContext, Page } from 'playwright';
import type { Database } from '@gmr/db';
import { POLLING_INTERVAL_MS, HEARTBEAT_INTERVAL_MS, SUPABASE_REALTIME_CHANNEL } from '@gmr/shared';

export interface BrowserHandle {
  browser: Browser;
  context: BrowserContext;
  page: Page;
}

export class TaskRunner {
  private supabase: SupabaseClient<Database>;
  private browserHandle: BrowserHandle;
  private running = false;
  private pollingTimer: ReturnType<typeof setInterval> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  constructor(supabase: SupabaseClient<Database>, browserHandle: BrowserHandle) {
    this.supabase = supabase;
    this.browserHandle = browserHandle;
  }

  async start(): Promise<void> {
    this.running = true;

    // Subscribe to realtime tasks channel
    this.supabase
      .channel(SUPABASE_REALTIME_CHANNEL)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'tasks' },
        (payload) => {
          if (payload.new && (payload.new as Record<string, unknown>)['status'] === 'pending') {
            this.processTask(payload.new as Record<string, unknown>).catch(console.error);
          }
        }
      )
      .subscribe();

    // Polling fallback
    this.pollingTimer = setInterval(() => this.pollTasks(), POLLING_INTERVAL_MS);

    // Heartbeat
    this.heartbeatTimer = setInterval(() => this.sendHeartbeat(), HEARTBEAT_INTERVAL_MS);

    await this.sendHeartbeat();
    await this.pollTasks();
  }

  async stop(): Promise<void> {
    this.running = false;
    if (this.pollingTimer) clearInterval(this.pollingTimer);
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    await this.supabase.removeAllChannels();
  }

  private async pollTasks(): Promise<void> {
    if (!this.running) return;

    const { data: tasks } = await this.supabase
      .from('tasks')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(1);

    if (tasks && tasks.length > 0) {
      await this.processTask(tasks[0] as Record<string, unknown>);
    }
  }

  private async processTask(task: Record<string, unknown>): Promise<void> {
    const taskId = task['id'] as string;
    const taskType = task['type'] as string;

    await this.supabase
      .from('tasks')
      .update({ status: 'running' })
      .eq('id', taskId);

    console.log(`Processing task: ${taskType} (${taskId})`);

    try {
      switch (taskType) {
        case 'phase1':
          console.log('Running Hunter Phase 1: Job Discovery...');
          // Phase execution will be implemented in build-agent-phases
          break;
        case 'phase2':
          console.log('Running Hunter Phase 2: Connection Requests...');
          break;
        case 'phase3':
          console.log('Running Harvester: Sending Messages...');
          break;
        case 'follow_ups':
          console.log('Running Follow-ups...');
          break;
        case 'tailor_resume':
          console.log('Tailoring resume...');
          break;
        default:
          console.warn(`Unknown task type: ${taskType}`);
      }

      await this.supabase
        .from('tasks')
        .update({ status: 'completed' })
        .eq('id', taskId);

      console.log(`Task completed: ${taskType} (${taskId})`);
    } catch (error) {
      console.error(`Task failed: ${taskType} (${taskId})`, error);
      await this.supabase
        .from('tasks')
        .update({ status: 'failed' })
        .eq('id', taskId);
    }
  }

  private async sendHeartbeat(): Promise<void> {
    try {
      const { data: session } = await this.supabase
        .from('agent_sessions')
        .select('id')
        .eq('status', 'online')
        .limit(1)
        .single();

      if (session) {
        await this.supabase
          .from('agent_sessions')
          .update({ last_heartbeat: new Date().toISOString() })
          .eq('id', session.id);
      } else {
        await this.supabase
          .from('agent_sessions')
          .insert({
            user_id: (await this.supabase.auth.getUser()).data.user?.id ?? '',
            status: 'online',
            last_heartbeat: new Date().toISOString(),
          });
      }
    } catch (error) {
      console.error('Heartbeat failed:', error);
    }
  }
}
