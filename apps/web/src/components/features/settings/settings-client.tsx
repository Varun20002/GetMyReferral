"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  DEFAULT_TITLE_FAIL_KEYWORDS,
  DEFAULT_TITLE_PASS_KEYWORDS,
  RATE_LIMITS,
  SESSION,
} from "@gmr/shared";
import { Info, Loader2 } from "lucide-react";

import { updateProfile } from "@/app/actions/profile";
import { saveApiKey } from "@/app/actions/api-keys";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const EXPERIENCE_OPTIONS = [
  { value: "0-1", label: "0–1 years" },
  { value: "1-2", label: "1–2 years" },
  { value: "2-3", label: "2–3 years" },
  { value: "3-5", label: "3–5 years" },
  { value: "5+", label: "5+ years" },
] as const;

const WORK_TYPE_OPTIONS = [
  { value: "full_time", label: "Full-time" },
  { value: "internship", label: "Internship" },
  { value: "both", label: "Both" },
] as const;

const RAMP_OPTIONS = [
  { value: "conservative", label: "Conservative" },
  { value: "moderate", label: "Moderate" },
  { value: "aggressive", label: "Aggressive" },
] as const;

const PROVIDERS = [
  { value: "minimax", label: "MiniMax" },
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
] as const;

const DEFAULT_LIMITS = RATE_LIMITS.free;

function joinKeywords(value: unknown, fallback: string[]): string {
  if (Array.isArray(value) && value.every((x) => typeof x === "string")) {
    return (value as string[]).join(", ");
  }
  return fallback.join(", ");
}

function formatCreatedAt(iso: unknown): string {
  if (typeof iso !== "string") return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return iso;
  return new Date(iso).toLocaleString();
}

function providerLabel(provider: string): string {
  const p = PROVIDERS.find((x) => x.value === provider);
  return p?.label ?? provider;
}

export type SettingsClientProps = {
  profile: Record<string, unknown> | null;
  apiKeys: Record<string, unknown>[];
};

export function SettingsClient({ profile, apiKeys }: SettingsClientProps) {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [targetRoles, setTargetRoles] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("0-1");
  const [location, setLocation] = useState("");
  const [workType, setWorkType] = useState("full_time");
  const [connectionTargetRole, setConnectionTargetRole] = useState("");

  const [titlePass, setTitlePass] = useState(
    DEFAULT_TITLE_PASS_KEYWORDS.join(", ")
  );
  const [titleFail, setTitleFail] = useState(
    DEFAULT_TITLE_FAIL_KEYWORDS.join(", ")
  );
  const [maxExperienceYears, setMaxExperienceYears] = useState("3");

  const [dailyConnLimit, setDailyConnLimit] = useState(
    String(DEFAULT_LIMITS.connections_per_day)
  );
  const [dailyMsgLimit, setDailyMsgLimit] = useState(
    String(DEFAULT_LIMITS.messages_per_day)
  );
  const [rampSpeed, setRampSpeed] = useState("moderate");

  const [newProvider, setNewProvider] = useState("minimax");
  const [newKey, setNewKey] = useState("");

  const [showKeywordTips, setShowKeywordTips] = useState(true);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingQual, setSavingQual] = useState(false);
  const [savingAgent, setSavingAgent] = useState(false);
  const [savingKey, setSavingKey] = useState(false);

  useEffect(() => {
    if (!profile) {
      setFullName("");
      setTargetRoles("");
      setExperienceLevel("0-1");
      setLocation("");
      setWorkType("full_time");
      setConnectionTargetRole("");
      setTitlePass(DEFAULT_TITLE_PASS_KEYWORDS.join(", "));
      setTitleFail(DEFAULT_TITLE_FAIL_KEYWORDS.join(", "));
      setMaxExperienceYears("3");
      setDailyConnLimit(String(DEFAULT_LIMITS.connections_per_day));
      setDailyMsgLimit(String(DEFAULT_LIMITS.messages_per_day));
      setRampSpeed("moderate");
      return;
    }

    setFullName(String(profile.full_name ?? ""));
    setTargetRoles(joinKeywords(profile.target_roles, []));
    setExperienceLevel(String(profile.experience_level ?? "0-1"));
    setLocation(String(profile.location ?? ""));
    setWorkType(String(profile.work_type ?? "full_time"));
    setConnectionTargetRole(String(profile.connection_target_role ?? ""));
    setTitlePass(
      joinKeywords(profile.title_pass_keywords, DEFAULT_TITLE_PASS_KEYWORDS)
    );
    setTitleFail(
      joinKeywords(profile.title_fail_keywords, DEFAULT_TITLE_FAIL_KEYWORDS)
    );
    setMaxExperienceYears(String(profile.max_experience_years ?? 3));
    setDailyConnLimit(
      String(
        profile.daily_connection_limit ?? DEFAULT_LIMITS.connections_per_day
      )
    );
    setDailyMsgLimit(
      String(profile.daily_message_limit ?? DEFAULT_LIMITS.messages_per_day)
    );
    setRampSpeed(String(profile.agent_ramp_speed ?? "moderate"));
  }, [profile]);

  async function handleSaveProfile() {
    setSavingProfile(true);
    try {
      const fd = new FormData();
      fd.append("full_name", fullName.trim());
      fd.append("target_roles", targetRoles.trim());
      fd.append("experience_level", experienceLevel);
      fd.append("location", location.trim());
      fd.append("work_type", workType);
      fd.append("connection_target_role", connectionTargetRole.trim());
      await updateProfile(fd);
      toast.success("Profile saved");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSaveQualification() {
    setSavingQual(true);
    try {
      const fd = new FormData();
      fd.append("title_pass_keywords", titlePass.trim());
      fd.append("title_fail_keywords", titleFail.trim());
      fd.append("max_experience_years", maxExperienceYears.trim());
      await updateProfile(fd);
      toast.success("Qualification rules saved");
      router.refresh();
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not save qualification rules"
      );
    } finally {
      setSavingQual(false);
    }
  }

  async function handleSaveAgentConfig() {
    setSavingAgent(true);
    try {
      const fd = new FormData();
      fd.append("daily_connection_limit", dailyConnLimit.trim());
      fd.append("daily_message_limit", dailyMsgLimit.trim());
      fd.append("agent_ramp_speed", rampSpeed);
      await updateProfile(fd);
      toast.success("Agent configuration saved");
      router.refresh();
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not save agent configuration"
      );
    } finally {
      setSavingAgent(false);
    }
  }

  async function handleSaveApiKey() {
    const trimmed = newKey.trim();
    if (!trimmed) {
      toast.error("Enter an API key");
      return;
    }
    setSavingKey(true);
    try {
      await saveApiKey(newProvider, trimmed);
      setNewKey("");
      toast.success("API key saved");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save API key");
    } finally {
      setSavingKey(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Profile, model keys, qualification rules, and agent behavior.
        </p>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="mb-6 grid h-auto w-full max-w-3xl grid-cols-2 gap-2 p-1 sm:grid-cols-4">
          <TabsTrigger value="profile" className="text-xs sm:text-sm">
            Profile
          </TabsTrigger>
          <TabsTrigger value="api-keys" className="text-xs sm:text-sm">
            API Keys
          </TabsTrigger>
          <TabsTrigger value="qualification" className="text-xs sm:text-sm">
            Qualification rules
          </TabsTrigger>
          <TabsTrigger value="agent" className="text-xs sm:text-sm">
            Agent config
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>
                How you introduce yourself and what roles you are targeting.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="settings-full-name">Full name</Label>
                <Input
                  id="settings-full-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  autoComplete="name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-target-roles">Target roles</Label>
                <Input
                  id="settings-target-roles"
                  value={targetRoles}
                  onChange={(e) => setTargetRoles(e.target.value)}
                  placeholder="Product Manager, Analyst, …"
                />
                <p className="text-xs text-muted-foreground">
                  Comma-separated list of titles you want to pursue.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Experience level</Label>
                  <Select
                    value={experienceLevel}
                    onValueChange={setExperienceLevel}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPERIENCE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Work type</Label>
                  <Select value={workType} onValueChange={setWorkType}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {WORK_TYPE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-location">Location</Label>
                <Input
                  id="settings-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, region, or remote"
                />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="settings-conn-role">Connection target role</Label>
                <Input
                  id="settings-conn-role"
                  value={connectionTargetRole}
                  onChange={(e) => setConnectionTargetRole(e.target.value)}
                  placeholder="Role title for outreach context"
                />
              </div>
              <Button
                type="button"
                onClick={handleSaveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                    Saving…
                  </>
                ) : (
                  "Save profile"
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="api-keys" className="space-y-6">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle>API keys</CardTitle>
              <CardDescription>
                Keys are encrypted at rest. Only you can replace them from this
                screen.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div
                className={cn(
                  "flex gap-3 rounded-lg border border-border/80 bg-muted/30 p-4 text-sm text-muted-foreground"
                )}
              >
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                <p>
                  Keys are used in order:{" "}
                  <span className="font-medium text-foreground">
                    MiniMax → OpenAI → Anthropic
                  </span>
                  . Add the providers you want; the agent tries each until one
                  succeeds.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-medium">Saved keys</h3>
                {apiKeys.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No keys yet. Add one below.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {apiKeys.map((row) => {
                      const id = String(row.id ?? "");
                      const provider = String(row.provider ?? "");
                      return (
                        <li
                          key={id || provider}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">
                              {providerLabel(provider)}
                            </span>
                            <Badge variant="secondary" className="font-mono">
                              sk-••••••••••••
                            </Badge>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            Added {formatCreatedAt(row.created_at)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-sm font-medium">Add or replace key</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Provider</Label>
                    <Select value={newProvider} onValueChange={setNewProvider}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PROVIDERS.map((p) => (
                          <SelectItem key={p.value} value={p.value}>
                            {p.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="new-api-key">API key</Label>
                    <Input
                      id="new-api-key"
                      type="password"
                      value={newKey}
                      onChange={(e) => setNewKey(e.target.value)}
                      placeholder="Paste secret key"
                      autoComplete="off"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={handleSaveApiKey}
                  disabled={savingKey}
                >
                  {savingKey ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                      Saving…
                    </>
                  ) : (
                    "Save API key"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qualification" className="space-y-6">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle>Qualification rules</CardTitle>
              <CardDescription>
                Control which job titles pass automated screening.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
                <Label
                  htmlFor="keyword-tips"
                  className="text-sm font-normal leading-snug"
                >
                  Show keyword tips
                </Label>
                <Switch
                  id="keyword-tips"
                  checked={showKeywordTips}
                  onCheckedChange={setShowKeywordTips}
                />
              </div>
              {showKeywordTips ? (
                <p className="text-sm text-muted-foreground">
                  Titles containing any pass keyword can qualify unless they also
                  hit a fail keyword. Keep lists short and specific to your
                  level.
                </p>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="title-pass">Title pass keywords</Label>
                <Input
                  id="title-pass"
                  value={titlePass}
                  onChange={(e) => setTitlePass(e.target.value)}
                  placeholder={DEFAULT_TITLE_PASS_KEYWORDS.join(", ")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="title-fail">Title fail keywords</Label>
                <Input
                  id="title-fail"
                  value={titleFail}
                  onChange={(e) => setTitleFail(e.target.value)}
                  placeholder={DEFAULT_TITLE_FAIL_KEYWORDS.join(", ")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max-exp">Max experience years</Label>
                <Input
                  id="max-exp"
                  type="number"
                  min={0}
                  max={40}
                  value={maxExperienceYears}
                  onChange={(e) => setMaxExperienceYears(e.target.value)}
                />
              </div>
              <Button
                type="button"
                onClick={handleSaveQualification}
                disabled={savingQual}
              >
                {savingQual ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                    Saving…
                  </>
                ) : (
                  "Save qualification rules"
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="agent" className="space-y-6">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle>Agent configuration</CardTitle>
              <CardDescription>
                Daily caps and how quickly the agent ramps activity.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="daily-conn">Daily connection limit</Label>
                  <Input
                    id="daily-conn"
                    type="number"
                    min={1}
                    max={200}
                    value={dailyConnLimit}
                    onChange={(e) => setDailyConnLimit(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Default {DEFAULT_LIMITS.connections_per_day} (free tier
                    reference).
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="daily-msg">Daily message limit</Label>
                  <Input
                    id="daily-msg"
                    type="number"
                    min={1}
                    max={500}
                    value={dailyMsgLimit}
                    onChange={(e) => setDailyMsgLimit(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Default {DEFAULT_LIMITS.messages_per_day} (free tier
                    reference).
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Ramp speed</Label>
                <Select value={rampSpeed} onValueChange={setRampSpeed}>
                  <SelectTrigger className="w-full max-w-md">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RAMP_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div
                className={cn(
                  "rounded-lg border border-dashed border-border/80 bg-muted/20 px-4 py-3 text-sm text-muted-foreground"
                )}
              >
                <p>
                  Agent runs in{" "}
                  <span className="font-medium text-foreground">
                    {SESSION.min_duration_minutes}–{SESSION.max_duration_minutes}{" "}
                    minute sessions
                  </span>{" "}
                  with breaks between runs so activity stays human-like.
                </p>
              </div>
              <Button
                type="button"
                onClick={handleSaveAgentConfig}
                disabled={savingAgent}
              >
                {savingAgent ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                    Saving…
                  </>
                ) : (
                  "Save agent configuration"
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
