"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";

const ENCRYPTION_KEY = process.env.API_KEY_ENCRYPTION_KEY ?? "0".repeat(64);

function encrypt(text: string): { encrypted: string; iv: string } {
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-256-cbc", Buffer.from(ENCRYPTION_KEY, "hex"), iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return { encrypted, iv: iv.toString("hex") };
}

function decrypt(encrypted: string, iv: string): string {
  const decipher = createDecipheriv("aes-256-cbc", Buffer.from(ENCRYPTION_KEY, "hex"), Buffer.from(iv, "hex"));
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export async function getApiKeys() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("api_keys")
    .select("id, provider, created_at")
    .eq("user_id", user.id);

  return data ?? [];
}

export async function saveApiKey(provider: string, key: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { encrypted, iv } = encrypt(key);

  // Upsert: delete existing for this provider, then insert
  await supabase
    .from("api_keys")
    .delete()
    .eq("user_id", user.id)
    .eq("provider", provider);

  const { error } = await supabase
    .from("api_keys")
    .insert({ user_id: user.id, provider, encrypted_key: encrypted, iv });

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/settings");
}

export async function getDecryptedApiKey(provider: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("api_keys")
    .select("encrypted_key, iv")
    .eq("user_id", user.id)
    .eq("provider", provider)
    .single();

  if (!data) return null;
  return decrypt(data.encrypted_key, data.iv);
}
