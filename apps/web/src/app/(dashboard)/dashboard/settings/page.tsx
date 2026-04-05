import { getProfile } from "@/app/actions/profile";
import { getApiKeys } from "@/app/actions/api-keys";
import { SettingsClient } from "@/components/features/settings/settings-client";

export default async function SettingsPage() {
  const profile = await getProfile();
  const apiKeys = await getApiKeys();
  return (
    <SettingsClient
      profile={profile as Record<string, unknown> | null}
      apiKeys={apiKeys as Record<string, unknown>[]}
    />
  );
}
