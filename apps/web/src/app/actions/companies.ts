"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getCompaniesForCampaign(campaignId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("companies")
    .select("*")
    .eq("campaign_id", campaignId)
    .order("last_activity_at", { ascending: false });

  return data ?? [];
}

export async function getCompaniesByStage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return {};

  const { data: campaigns } = await supabase
    .from("campaigns")
    .select("id")
    .eq("user_id", user.id);

  if (!campaigns?.length) return {};

  const campaignIds = campaigns.map((c) => c.id);
  const { data: companies } = await supabase
    .from("companies")
    .select("*")
    .in("campaign_id", campaignIds)
    .order("last_activity_at", { ascending: false });

  const grouped: Record<string, typeof companies> = {};
  for (const company of companies ?? []) {
    const stage = company.kanban_stage;
    if (!grouped[stage]) grouped[stage] = [];
    grouped[stage]!.push(company);
  }
  return grouped;
}

export async function getCompanyDetail(companyId: string) {
  const supabase = await createClient();

  const [companyRes, jobsRes, connectionsRes, messagesRes] = await Promise.all([
    supabase.from("companies").select("*").eq("id", companyId).single(),
    supabase.from("jobs").select("*").eq("company_id", companyId),
    supabase.from("connections").select("*").eq("company_id", companyId),
    supabase.from("connections").select("id").eq("company_id", companyId).then(async (connRes) => {
      if (!connRes.data?.length) return { data: [] };
      const connIds = connRes.data.map((c) => c.id);
      return supabase.from("messages").select("*").in("connection_id", connIds);
    }),
  ]);

  return {
    company: companyRes.data,
    jobs: jobsRes.data ?? [],
    connections: connectionsRes.data ?? [],
    messages: messagesRes.data ?? [],
  };
}

export async function updateCompanyStage(companyId: string, stage: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("companies")
    .update({ kanban_stage: stage })
    .eq("id", companyId);

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
}
