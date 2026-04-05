import { createClient } from "@/lib/supabase/server";
import { JobsClient } from "@/components/features/jobs/jobs-client";

export default async function JobsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: campaignsRaw } = await supabase
    .from("campaigns")
    .select("id")
    .eq("user_id", user.id);

  const campaigns = (campaignsRaw ?? []) as { id: string }[];
  if (!campaigns.length) return <JobsClient jobs={[]} />;

  const campaignIds = campaigns.map((c) => c.id);
  const { data: companiesRaw } = await supabase
    .from("companies")
    .select("id, name")
    .in("campaign_id", campaignIds);

  const companies = (companiesRaw ?? []) as { id: string; name: string }[];
  if (!companies.length) return <JobsClient jobs={[]} />;

  const companyIds = companies.map((c) => c.id);
  const { data: jobsRaw } = await supabase
    .from("jobs")
    .select("*")
    .in("company_id", companyIds)
    .order("created_at", { ascending: false });

  const jobs = (jobsRaw ?? []) as Record<string, unknown>[];
  const companyMap = Object.fromEntries(companies.map((c) => [c.id, c.name]));
  const enriched = jobs.map((j) => ({
    ...j,
    company_name: companyMap[String(j.company_id)] ?? "Unknown",
  }));

  return <JobsClient jobs={enriched} />;
}
