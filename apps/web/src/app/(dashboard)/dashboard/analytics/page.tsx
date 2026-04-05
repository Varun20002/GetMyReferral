import { getCompaniesByStage } from "@/app/actions/companies";
import { getDailyStats } from "@/app/actions/tasks";
import { createClient } from "@/lib/supabase/server";
import { AnalyticsClient } from "@/components/features/analytics/analytics-client";

type CompanyMetrics = {
  jobs_count: number;
  connections_sent: number;
  connections_accepted: number;
  messages_sent: number;
  responses_received: number;
};

export default async function AnalyticsPage() {
  const [byStage, dailyStats] = await Promise.all([
    getCompaniesByStage(),
    getDailyStats(30),
  ]);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const rows = Object.values(byStage).flat() as unknown as CompanyMetrics[];

  let totalJobs = 0;
  let totalCompanies = 0;
  let totalConnections = 0;
  let totalAccepted = 0;
  let totalMessages = 0;
  let totalResponses = 0;

  for (const c of rows) {
    if (c == null) continue;
    totalCompanies += 1;
    totalJobs += c.jobs_count;
    totalConnections += c.connections_sent;
    totalAccepted += c.connections_accepted;
    totalMessages += c.messages_sent;
    totalResponses += c.responses_received;
  }

  return (
    <AnalyticsClient
      dailyStats={dailyStats as Record<string, unknown>[]}
      funnel={{
        jobs_scanned: totalJobs,
        companies_qualified: totalCompanies,
        connections_sent: totalConnections,
        connections_accepted: totalAccepted,
        messages_sent: totalMessages,
        responses_received: totalResponses,
      }}
    />
  );
}
