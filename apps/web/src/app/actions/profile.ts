"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getProfile() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  return data;
}

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const updates: Record<string, unknown> = {};
  const fields = [
    "full_name", "experience_level", "location", "work_type",
    "connection_target_role", "max_experience_years",
    "agent_ramp_speed", "daily_connection_limit", "daily_message_limit",
  ];

  const numericFields = new Set([
    "max_experience_years",
    "daily_connection_limit",
    "daily_message_limit",
  ]);

  for (const field of fields) {
    const value = formData.get(field);
    if (value !== null && value !== "") {
      updates[field] = numericFields.has(field)
        ? parseInt(value as string, 10)
        : value;
    }
  }

  const targetRoles = formData.get("target_roles") as string;
  if (targetRoles) updates.target_roles = targetRoles.split(",").map((r) => r.trim());

  const passKeywords = formData.get("title_pass_keywords") as string;
  if (passKeywords) updates.title_pass_keywords = passKeywords.split(",").map((k) => k.trim());

  const failKeywords = formData.get("title_fail_keywords") as string;
  if (failKeywords) updates.title_fail_keywords = failKeywords.split(",").map((k) => k.trim());

  const { error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/settings");
}

export async function completeOnboarding() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);
}
