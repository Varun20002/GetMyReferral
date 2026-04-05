"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createCampaign(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const name = formData.get("name") as string;
  const searchParams = {
    roles: formData.get("roles") as string,
    location: formData.get("location") as string,
    workType: formData.get("workType") as string,
  };

  const { data, error } = await supabase
    .from("campaigns")
    .insert({ user_id: user.id, name, search_params: searchParams })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
  return data;
}

export async function getCampaigns() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("campaigns")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return data ?? [];
}

export async function updateCampaignStatus(campaignId: string, status: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("campaigns")
    .update({ status })
    .eq("id", campaignId);

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
}
