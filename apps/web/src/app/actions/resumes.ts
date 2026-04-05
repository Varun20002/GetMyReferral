"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getBaseResumes() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("base_resumes")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return data ?? [];
}

export async function createBaseResume(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const name = formData.get("name") as string;
  const latexSource = formData.get("latex_source") as string;
  const isDefault = formData.get("is_default") === "true";

  if (isDefault) {
    await supabase
      .from("base_resumes")
      .update({ is_default: false })
      .eq("user_id", user.id);
  }

  const { data, error } = await supabase
    .from("base_resumes")
    .insert({ user_id: user.id, name, latex_source: latexSource, is_default: isDefault })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/resumes");
  return data;
}

export async function updateBaseResume(id: string, latexSource: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("base_resumes")
    .update({ latex_source: latexSource })
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/resumes");
}

export async function getTailoredResumes(companyId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("tailored_resumes")
    .select("*")
    .eq("company_id", companyId);

  return data ?? [];
}
