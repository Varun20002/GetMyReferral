"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getMessageTemplates() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("message_templates")
    .select("*")
    .eq("user_id", user.id)
    .order("sort_order", { ascending: true });

  return data ?? [];
}

export async function createMessageTemplate(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("message_templates")
    .insert({
      user_id: user.id,
      name: formData.get("name") as string,
      type: formData.get("type") as string,
      body: formData.get("body") as string,
      delay_days: formData.get("delay_days") ? parseInt(formData.get("delay_days") as string, 10) : null,
      sort_order: formData.get("sort_order") ? parseInt(formData.get("sort_order") as string, 10) : 0,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/templates");
  return data;
}

export async function updateMessageTemplate(id: string, formData: FormData) {
  const supabase = await createClient();
  const updates: Record<string, unknown> = {};
  
  const fields = ["name", "type", "body"];
  for (const field of fields) {
    const value = formData.get(field);
    if (value !== null) updates[field] = value;
  }

  if (formData.get("delay_days")) {
    updates.delay_days = parseInt(formData.get("delay_days") as string, 10);
  }
  if (formData.get("is_active") !== null) {
    updates.is_active = formData.get("is_active") === "true";
  }

  const { error } = await supabase
    .from("message_templates")
    .update(updates)
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/templates");
}

export async function deleteMessageTemplate(id: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("message_templates")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/templates");
}
