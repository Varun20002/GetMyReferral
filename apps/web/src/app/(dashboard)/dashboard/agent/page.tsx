import { getAgentSession, getDailyStats } from "@/app/actions/tasks";
import { AgentStatusClient } from "@/components/features/agent/agent-status-client";

export default async function AgentPage() {
  const session = await getAgentSession();
  const todayStats = await getDailyStats(7);
  return (
    <AgentStatusClient
      session={session as Record<string, unknown> | null}
      recentStats={todayStats as Record<string, unknown>[]}
    />
  );
}
