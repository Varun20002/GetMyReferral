"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Activity,
  ClipboardCopy,
  HeartPulse,
  Shield,
  Timer,
} from "lucide-react";
import { HEARTBEAT_INTERVAL_MS, RATE_LIMITS } from "@gmr/shared";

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
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

const LIMITS = RATE_LIMITS.free;
const STALE_MS = HEARTBEAT_INTERVAL_MS * 3 + 15_000;

function localDateString(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function num(row: Record<string, unknown>, key: string): number {
  const v = row[key];
  return typeof v === "number" && !Number.isNaN(v) ? v : 0;
}

function str(row: Record<string, unknown> | null, key: string): string | null {
  if (!row) return null;
  const v = row[key];
  return typeof v === "string" ? v : null;
}

function formatRelativeHeartbeat(iso: string | null): string {
  if (!iso) return "Never";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "Unknown";
  const diffSec = Math.round((Date.now() - t) / 1000);
  if (diffSec < 5) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 48) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

function utilizationTier(pct: number): "green" | "yellow" | "red" {
  if (pct < 70) return "green";
  if (pct <= 90) return "yellow";
  return "red";
}

function LimitProgress({ value }: { value: number }) {
  const pct = Math.min(100, Math.max(0, value));
  const tier = utilizationTier(pct);
  return (
    <Progress
      value={pct}
      className={cn(
        "h-2",
        tier === "green" && "[&>div:last-child]:bg-emerald-500",
        tier === "yellow" && "[&>div:last-child]:bg-amber-500",
        tier === "red" && "[&>div:last-child]:bg-red-500"
      )}
    />
  );
}

function parseSafetyMetrics(session: Record<string, unknown> | null): {
  score: number | null;
  factors: Array<{ label: string; value: string }>;
} {
  const raw = session?.safety_metrics;
  const metrics =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : null;

  const defaultFactors = [
    { label: "Acceptance rate", value: "No data yet" },
    { label: "Response rate", value: "No data yet" },
    { label: "Pending invitations", value: "No data yet" },
    { label: "Volume vs. limits", value: "No data yet" },
  ];

  if (!metrics) {
    return { score: null, factors: defaultFactors };
  }

  const score =
    typeof metrics.safety_score === "number"
      ? metrics.safety_score
      : typeof metrics.score === "number"
        ? metrics.score
        : null;

  const factorsRaw = metrics.factors;
  if (Array.isArray(factorsRaw) && factorsRaw.length > 0) {
    const factors = factorsRaw.map((f) => {
      const o = f as Record<string, unknown>;
      return {
        label: String(o.label ?? o.name ?? "Factor"),
        value: String(o.value ?? o.detail ?? "—"),
      };
    });
    return { score, factors };
  }

  const factors: Array<{ label: string; value: string }> = [];
  if (typeof metrics.acceptance_rate === "number") {
    factors.push({
      label: "Acceptance rate",
      value: `${Math.round(metrics.acceptance_rate * 100)}%`,
    });
  }
  if (typeof metrics.response_rate === "number") {
    factors.push({
      label: "Response rate",
      value: `${Math.round(metrics.response_rate * 100)}%`,
    });
  }
  if (typeof metrics.pending_invitations === "number") {
    factors.push({
      label: "Pending invitations",
      value: String(metrics.pending_invitations),
    });
  }
  if (typeof metrics.volume_note === "string") {
    factors.push({ label: "Volume vs. limits", value: metrics.volume_note });
  }

  return {
    score,
    factors: factors.length > 0 ? factors : defaultFactors,
  };
}

function activityDayLabel(statDate: string): string {
  const today = localDateString();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = localDateString(y);
  if (statDate === today) return "Today";
  if (statDate === yesterday) return "Yesterday";
  const [yy, mm, dd] = statDate.split("-").map(Number);
  const d = new Date(yy, (mm ?? 1) - 1, dd ?? 1);
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function CopyCommandBlock({ label, command }: { label: string; command: string }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <pre
          className={cn(
            "min-w-0 flex-1 overflow-x-auto rounded-lg border border-border bg-zinc-950 px-4 py-3",
            "font-mono text-sm text-zinc-100"
          )}
        >
          <code>{command}</code>
        </pre>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(command);
              toast.success("Copied to clipboard");
            } catch {
              toast.error("Could not copy");
            }
          }}
        >
          <ClipboardCopy className="mr-2 size-4" aria-hidden />
          Copy
        </Button>
      </div>
    </div>
  );
}

export type AgentStatusClientProps = {
  session: Record<string, unknown> | null;
  recentStats: Record<string, unknown>[];
};

export function AgentStatusClient({
  session,
  recentStats,
}: AgentStatusClientProps) {
  const router = useRouter();
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      router.refresh();
    }, 10_000);
    return () => window.clearInterval(id);
  }, [autoRefresh, router]);

  const lastHeartbeat = str(session, "last_heartbeat");
  const statusRaw = str(session, "status");
  const heartbeatMs = lastHeartbeat ? new Date(lastHeartbeat).getTime() : NaN;
  const fresh =
    !Number.isNaN(heartbeatMs) && Date.now() - heartbeatMs < STALE_MS;
  const isOnline = statusRaw === "online" && fresh;

  const safety = useMemo(() => parseSafetyMetrics(session), [session]);

  const metrics = useMemo(() => {
    const today = localDateString();
    const todayRow = recentStats.find((r) => str(r, "stat_date") === today);
    const todayConn = todayRow ? num(todayRow, "connections_sent") : 0;
    const todayMsg = todayRow ? num(todayRow, "messages_sent") : 0;
    const todayFu = todayRow ? num(todayRow, "follow_ups_sent") : 0;

    let weekConn = 0;
    for (const r of recentStats) {
      weekConn += num(r, "connections_sent");
    }

    return {
      todayConn,
      todayMsg,
      todayFu,
      weekConn,
    };
  }, [recentStats]);

  const connTodayPct =
    (metrics.todayConn / LIMITS.connections_per_day) * 100 || 0;
  const connWeekPct =
    (metrics.weekConn / LIMITS.connections_per_week) * 100 || 0;
  const msgTodayPct =
    (metrics.todayMsg / LIMITS.messages_per_day) * 100 || 0;
  const fuTodayPct =
    (metrics.todayFu / LIMITS.follow_ups_per_day) * 100 || 0;

  const safetyMetricsObj =
    session?.safety_metrics &&
    typeof session.safety_metrics === "object" &&
    !Array.isArray(session.safety_metrics)
      ? (session.safety_metrics as Record<string, unknown>)
      : null;
  const currentTaskRaw =
    (safetyMetricsObj?.current_task as string | undefined) ??
    (safetyMetricsObj?.task as string | undefined) ??
    (safetyMetricsObj?.active_task as string | undefined);

  const currentTaskLabel =
    currentTaskRaw?.trim() ||
    (isOnline ? "Idle — waiting for tasks" : "—");

  const sortedFeed = useMemo(() => {
    return [...recentStats]
      .filter((r) => typeof str(r, "stat_date") === "string")
      .sort((a, b) =>
        String(str(b, "stat_date")).localeCompare(String(str(a, "stat_date")))
      )
      .slice(0, 10);
  }, [recentStats]);

  const scoreColor =
    safety.score === null
      ? "text-muted-foreground"
      : safety.score >= 80
        ? "text-emerald-600 dark:text-emerald-400"
        : safety.score >= 50
          ? "text-amber-600 dark:text-amber-400"
          : "text-red-600 dark:text-red-400";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Agent status</h1>
          <p className="text-sm text-muted-foreground">
            Live connection health, limits, and recent automation activity.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
          <Switch
            id="agent-auto-refresh"
            checked={autoRefresh}
            onCheckedChange={setAutoRefresh}
          />
          <Label htmlFor="agent-auto-refresh" className="text-sm font-normal">
            Auto-refresh every 10s
          </Label>
        </div>
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <HeartPulse className="size-5 text-muted-foreground" aria-hidden />
            Status
          </CardTitle>
          <CardDescription>
            Derived from the latest agent session and heartbeat.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                "flex size-14 items-center justify-center rounded-full border-2",
                isOnline
                  ? "border-emerald-500/60 bg-emerald-500/10"
                  : "border-muted-foreground/30 bg-muted/40"
              )}
              aria-hidden
            >
              <span
                className={cn(
                  "size-6 rounded-full",
                  isOnline ? "bg-emerald-500 shadow-[0_0_12px_rgba(34,197,94,0.6)]" : "bg-muted-foreground/50"
                )}
              />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                {isOnline ? "Online" : "Offline"}
              </p>
              <p className="text-sm text-muted-foreground">
                Last heartbeat: {formatRelativeHeartbeat(lastHeartbeat)}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-1 sm:items-end">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Timer className="size-4 shrink-0" aria-hidden />
              <span>Current task</span>
            </div>
            <p className="text-sm font-medium sm:text-right">{currentTaskLabel}</p>
            {!fresh && statusRaw === "online" && (
              <Badge variant="outline" className="w-fit sm:ml-auto">
                Stale heartbeat
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="size-5 text-muted-foreground" aria-hidden />
              Safety score
            </CardTitle>
            <CardDescription>
              Aggregated risk signal from the agent (0–100). Higher is safer.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-baseline gap-2">
              <span className={cn("text-5xl font-bold tabular-nums", scoreColor)}>
                {safety.score === null ? "—" : safety.score}
              </span>
              {safety.score !== null ? (
                <span className="text-muted-foreground">/ 100</span>
              ) : null}
            </div>
            <Separator />
            <ul className="space-y-3">
              {safety.factors.map((f) => (
                <li
                  key={f.label}
                  className="flex items-start justify-between gap-4 text-sm"
                >
                  <span className="text-muted-foreground">{f.label}</span>
                  <span className="text-right font-medium">{f.value}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-lg">Daily limits</CardTitle>
            <CardDescription>
              Free tier caps from your plan ({LIMITS.connections_per_day}{" "}
              connections / day). Bars turn yellow near the cap, red when you
              are over 90% utilized.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">Connections</span>
                <span className="text-muted-foreground">
                  {metrics.todayConn}/{LIMITS.connections_per_day} today ·{" "}
                  {metrics.weekConn}/{LIMITS.connections_per_week} this week
                </span>
              </div>
              <LimitProgress value={connTodayPct} />
              <p className="text-xs text-muted-foreground">Today</p>
              <LimitProgress value={connWeekPct} />
              <p className="text-xs text-muted-foreground">This week</p>
            </div>
            <Separator />
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">Messages</span>
                <span className="text-muted-foreground">
                  {metrics.todayMsg}/{LIMITS.messages_per_day} today
                </span>
              </div>
              <LimitProgress value={msgTodayPct} />
            </div>
            <Separator />
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">Follow-ups</span>
                <span className="text-muted-foreground">
                  {metrics.todayFu}/{LIMITS.follow_ups_per_day} today
                </span>
              </div>
              <LimitProgress value={fuTodayPct} />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-lg">Setup instructions</CardTitle>
            <CardDescription>
              Install the CLI, authenticate, and start the agent.{" "}
              <span className="font-medium text-foreground">
                Chrome opens for a one-time LinkedIn login
              </span>{" "}
              so the agent can run campaigns with your session.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <ol className="list-inside list-decimal space-y-1 text-sm text-muted-foreground">
              <li>Install the GetMyReferral CLI globally.</li>
              <li>Run auth login and complete the browser flow.</li>
              <li>Start the agent; keep the terminal open while it runs.</li>
            </ol>
            <CopyCommandBlock label="1. Install" command="npm install -g getmyreferral" />
            <CopyCommandBlock label="2. Authenticate" command="gmr auth login" />
            <CopyCommandBlock label="3. Start agent" command="gmr agent start" />
            <p className="text-sm text-muted-foreground">
              When Chrome launches, sign in to LinkedIn once. The agent reuses
              that profile for automation. Use a dedicated machine or profile
              if you share the computer.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="size-5 text-muted-foreground" aria-hidden />
              Activity feed
            </CardTitle>
            <CardDescription>
              Recent daily totals from your agent (up to 10 days).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sortedFeed.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No activity recorded yet. Start the agent to populate this feed.
              </p>
            ) : (
              <ul className="space-y-4">
                {sortedFeed.map((row) => {
                  const date = str(row, "stat_date") ?? "";
                  const c = num(row, "connections_sent");
                  const m = num(row, "messages_sent");
                  const f = num(row, "follow_ups_sent");
                  const parts = [
                    `${c} connection${c === 1 ? "" : "s"}`,
                    `${m} message${m === 1 ? "" : "s"}`,
                  ];
                  if (f > 0) {
                    parts.push(`${f} follow-up${f === 1 ? "" : "s"}`);
                  }
                  return (
                    <li key={date} className="text-sm">
                      <span className="font-medium text-foreground">
                        {activityDayLabel(date)}:
                      </span>{" "}
                      <span className="text-muted-foreground">
                        {parts.join(", ")}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
