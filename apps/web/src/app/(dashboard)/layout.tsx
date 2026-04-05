import { redirect } from "next/navigation";

import { Sidebar } from "@/components/layout/sidebar";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("onboarding_completed, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  const profile = profileRow as
    | { onboarding_completed: boolean; full_name: string }
    | null;

  if (!profile?.onboarding_completed) {
    redirect("/onboarding");
  }

  const metaName = user.user_metadata?.full_name;
  const displayName =
    profile.full_name?.trim() ||
    (typeof metaName === "string" ? metaName.trim() : "") ||
    user.email?.split("@")[0] ||
    "User";

  const avatarUrl = user.user_metadata?.avatar_url;
  const avatar =
    typeof avatarUrl === "string" && avatarUrl.length > 0 ? avatarUrl : null;

  return (
    <div className="min-h-svh bg-background">
      <Sidebar email={user.email ?? ""} name={displayName} avatarUrl={avatar} />
      <main className="min-h-svh min-w-0 pl-60">
        <div className="mx-auto max-w-6xl p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
