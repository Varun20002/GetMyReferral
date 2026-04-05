import { notFound } from "next/navigation";

import { CompanyDetailClient } from "@/components/features/company-detail/company-detail-client";
import { createClient } from "@/lib/supabase/server";

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data: campaigns } = await supabase
    .from("campaigns")
    .select("id")
    .eq("user_id", user.id);

  if (!campaigns?.length) notFound();

  const campaignIds = (campaigns as { id: string }[]).map((c) => c.id);

  const { data: company } = await supabase
    .from("companies")
    .select("*")
    .in("campaign_id", campaignIds)
    .eq("slug", slug)
    .single();

  if (!company) notFound();

  const row = company as { id: string };

  const [jobsRes, connectionsRes] = await Promise.all([
    supabase.from("jobs").select("*").eq("company_id", row.id),
    supabase.from("connections").select("*").eq("company_id", row.id),
  ]);

  const connectionIds = (
    (connectionsRes.data ?? []) as { id: string }[]
  ).map((c) => c.id);
  const messagesRes = connectionIds.length
    ? await supabase.from("messages").select("*").in("connection_id", connectionIds)
    : { data: [] };

  const followUpsRes = connectionIds.length
    ? await supabase.from("follow_ups").select("*").in("connection_id", connectionIds)
    : { data: [] };

  const tailoredRes = await supabase
    .from("tailored_resumes")
    .select("*")
    .eq("company_id", row.id);

  return (
    <CompanyDetailClient
      company={company as Record<string, unknown>}
      jobs={(jobsRes.data ?? []) as Record<string, unknown>[]}
      connections={(connectionsRes.data ?? []) as Record<string, unknown>[]}
      messages={(messagesRes.data ?? []) as Record<string, unknown>[]}
      followUps={(followUpsRes.data ?? []) as Record<string, unknown>[]}
      tailoredResumes={(tailoredRes.data ?? []) as Record<string, unknown>[]}
    />
  );
}
