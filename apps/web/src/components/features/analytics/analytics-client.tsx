"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Copy,
  Filter,
  MessageSquare,
  Minus,
  Send,
  Shield,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const COLORS = {
  connections: "#3b82f6",
  messages: "#f97316",
  followUps: "#8b5cf6",
  responses: "#22c55e",
} as const;

type FunnelTotals = {
  jobs_scanned: number;
  companies_qualified: number;
  connections_sent: number;
  connections_accepted: number;
  messages_sent: number;
  responses_received: number;
};

type DailyStatRow = {
  stat_date: string;
  connections_sent?: number;
  messages_sent?: number;
  follow_ups_sent?: number;
};

function parseDailyStats(rows: Record<string, unknown>[]): DailyStatRow[] {
  return rows.map((r) => ({
    stat_date: String(r.stat_date ?? ""),
    connections_sent: Number(r.connections_sent ?? 0),
    messages_sent: Number(r.messages_sent ?? 0),
    follow_ups_sent: Number(r.follow_ups_sent ?? 0),
  }));
}

function pct(n: number, d: number) {
  if (d <= 0) return 0;
  return Math.round((n / d) * 1000) / 10;
}

function sum(nums: number[]) {
  return nums.reduce((a, b) => a + b, 0);
}

function formatShortDate(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function buildLastNDaysChartData(stats: DailyStatRow[], days: number) {
  const map = new Map(stats.map((s) => [s.stat_date, s]));
  const out: {
    date: string;
    label: string;
    connections: number;
    messages: number;
    followUps: number;
  }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    const row = map.get(key);
    out.push({
      date: key,
      label: formatShortDate(key),
      connections: row?.connections_sent ?? 0,
      messages: row?.messages_sent ?? 0,
      followUps: row?.follow_ups_sent ?? 0,
    });
  }
  return out;
}

function connectionSendTrend(chartData: ReturnType<typeof buildLastNDaysChartData>) {
  if (chartData.length < 4) {
    return { dir: "flat" as const, label: "—", pct: 0 };
  }
  const mid = Math.floor(chartData.length / 2);
  const first = sum(chartData.slice(0, mid).map((d) => d.connections));
  const second = sum(chartData.slice(mid).map((d) => d.connections));
  if (first === 0 && second === 0) {
    return { dir: "flat" as const, label: "No activity", pct: 0 };
  }
  if (first === 0) {
    return { dir: "up" as const, label: "New activity", pct: 100 };
  }
  const change = ((second - first) / first) * 100;
  const rounded = Math.round(change * 10) / 10;
  if (Math.abs(change) < 3) {
    return { dir: "flat" as const, label: "Stable", pct: rounded };
  }
  return {
    dir: change > 0 ? ("up" as const) : ("down" as const),
    label: `${rounded > 0 ? "+" : ""}${rounded}%`,
    pct: rounded,
  };
}

type AnalyticsClientProps = {
  dailyStats: Record<string, unknown>[];
  funnel: FunnelTotals;
};

export function AnalyticsClient({ dailyStats, funnel }: AnalyticsClientProps) {
  const parsed = useMemo(() => parseDailyStats(dailyStats), [dailyStats]);
  const chart30 = useMemo(() => buildLastNDaysChartData(parsed, 30), [parsed]);
  const chart7 = useMemo(() => buildLastNDaysChartData(parsed, 7), [parsed]);

  const acceptanceRate = pct(funnel.connections_accepted, funnel.connections_sent);
  const responseRate = pct(funnel.responses_received, funnel.messages_sent);

  const trend = useMemo(() => connectionSendTrend(chart30), [chart30]);

  const funnelSteps = useMemo(() => {
    const steps = [
      { key: "jobs", name: "Jobs Scanned", value: funnel.jobs_scanned },
      { key: "co", name: "Companies Qualified", value: funnel.companies_qualified },
      { key: "conn", name: "Connections Sent", value: funnel.connections_sent },
      { key: "acc", name: "Accepted", value: funnel.connections_accepted },
      { key: "msg", name: "Messaged", value: funnel.messages_sent },
      { key: "resp", name: "Responses", value: funnel.responses_received },
    ];
    const max = Math.max(...steps.map((s) => s.value), 1);
    return steps.map((s, i) => ({
      ...s,
      widthPct: Math.round((s.value / max) * 1000) / 10,
      conversionFromPrev:
        i === 0
          ? null
          : pct(steps[i].value, steps[i - 1].value),
    }));
  }, [funnel]);

  const pieMix = useMemo(() => {
    const conn = sum(chart30.map((d) => d.connections));
    const msg = sum(chart30.map((d) => d.messages));
    const fu = sum(chart30.map((d) => d.followUps));
    const total = conn + msg + fu;
    if (total === 0) return null;
    return [
      { name: "Connections", value: conn, fill: COLORS.connections },
      { name: "Messages", value: msg, fill: COLORS.messages },
      { name: "Follow-ups", value: fu, fill: COLORS.followUps },
    ];
  }, [chart30]);

  const acceptanceSpark = useMemo(
    () =>
      chart7.map((d) => ({
        label: d.label,
        rate: acceptanceRate,
        volume: d.connections,
      })),
    [chart7, acceptanceRate]
  );

  const responseSpark = useMemo(
    () =>
      chart7.map((d) => ({
        label: d.label,
        rate: responseRate,
        volume: d.messages,
      })),
    [chart7, responseRate]
  );

  const safetyScore = 72;
  const safetyColor =
    safetyScore >= 70
      ? "text-emerald-600"
      : safetyScore >= 40
        ? "text-amber-600"
        : "text-red-600";
  const safetyBarClass =
    safetyScore >= 70 ? "bg-emerald-500" : safetyScore >= 40 ? "bg-amber-500" : "bg-red-500";

  function copySummary() {
    const text = [
      `Connections sent: ${funnel.connections_sent}`,
      `Messages sent: ${funnel.messages_sent}`,
      `Acceptance rate: ${acceptanceRate}%`,
      `Response rate: ${responseRate}%`,
    ].join("\n");
    void navigator.clipboard.writeText(text).then(() => {
      toast.success("Summary copied to clipboard");
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
          <p className="mt-1 text-muted-foreground">
            Outcomes, funnel, and daily activity across your campaigns
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" className="shrink-0 gap-2" onClick={copySummary}>
          <Copy className="size-4" aria-hidden />
          Copy summary
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Connections sent</CardTitle>
            <Send className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{funnel.connections_sent}</div>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              {trend.dir === "up" ? (
                <ArrowUpRight className="size-3.5 text-emerald-600" aria-hidden />
              ) : trend.dir === "down" ? (
                <ArrowDownRight className="size-3.5 text-red-600" aria-hidden />
              ) : (
                <Minus className="size-3.5 opacity-60" aria-hidden />
              )}
              <span>30d trend: {trend.label}</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Messages sent</CardTitle>
            <MessageSquare className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{funnel.messages_sent}</div>
            <p className="text-xs text-muted-foreground">Total across qualified companies</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Response rate</CardTitle>
            <BarChart3 className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{responseRate}%</div>
            <p className="text-xs text-muted-foreground">Responses ÷ messages sent</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Acceptance rate</CardTitle>
            <Filter className="size-4 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{acceptanceRate}%</div>
            <p className="text-xs text-muted-foreground">Acceptances ÷ invitations sent</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="activity" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="funnel">Funnel</TabsTrigger>
          <TabsTrigger value="rates">Rates</TabsTrigger>
        </TabsList>

        <TabsContent value="activity" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Daily activity</CardTitle>
              <CardDescription>
                Stacked volume over the last 30 days — connections, messages, and follow-ups
              </CardDescription>
            </CardHeader>
            <CardContent className="pl-0">
              <div className="h-[320px] w-full pr-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chart30} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fillConnections" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.connections} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={COLORS.connections} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="fillMessages" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.messages} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={COLORS.messages} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="fillFollowUps" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.followUps} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={COLORS.followUps} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={36} />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0]?.payload as (typeof chart30)[0];
                        return (
                          <div className="rounded-md border bg-background px-3 py-2 text-sm shadow-md">
                            <p className="font-medium">{row?.date ?? label}</p>
                            <ul className="mt-2 space-y-1 text-xs">
                              <li className="flex justify-between gap-6">
                                <span style={{ color: COLORS.connections }}>Connections</span>
                                <span className="tabular-nums font-medium">{row?.connections ?? 0}</span>
                              </li>
                              <li className="flex justify-between gap-6">
                                <span style={{ color: COLORS.messages }}>Messages</span>
                                <span className="tabular-nums font-medium">{row?.messages ?? 0}</span>
                              </li>
                              <li className="flex justify-between gap-6">
                                <span style={{ color: COLORS.followUps }}>Follow-ups</span>
                                <span className="tabular-nums font-medium">{row?.followUps ?? 0}</span>
                              </li>
                            </ul>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="connections"
                      name="Connections"
                      stackId="1"
                      stroke={COLORS.connections}
                      fill="url(#fillConnections)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="messages"
                      name="Messages"
                      stackId="1"
                      stroke={COLORS.messages}
                      fill="url(#fillMessages)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="followUps"
                      name="Follow-ups"
                      stackId="1"
                      stroke={COLORS.followUps}
                      fill="url(#fillFollowUps)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">30-day mix</CardTitle>
                <CardDescription>Share of outbound actions in the chart period</CardDescription>
              </CardHeader>
              <CardContent>
                {pieMix ? (
                  <>
                    <div className="mx-auto h-[220px] w-full max-w-sm">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieMix}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={52}
                            outerRadius={80}
                            paddingAngle={2}
                          >
                            {pieMix.map((entry, i) => (
                              <Cell key={entry.name + i} fill={entry.fill} stroke="transparent" />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value: number, name: string) => [`${value}`, name]}
                            contentStyle={{ borderRadius: 8 }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <ul className="mt-2 flex flex-wrap justify-center gap-4 text-xs text-muted-foreground">
                      {pieMix.map((p) => (
                        <li key={p.name} className="flex items-center gap-2">
                          <span className="size-2.5 rounded-sm" style={{ backgroundColor: p.fill }} />
                          {p.name}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    No outbound activity in the last 30 days yet.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="funnel" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pipeline funnel</CardTitle>
              <CardDescription>Horizontal bars sized to each step — narrower segments reflect drop-off</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={funnelSteps}
                    margin={{ top: 8, right: 24, left: 8, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal className="stroke-muted" />
                    <XAxis type="number" tickLine={false} axisLine={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={148}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(v: number) => [v.toLocaleString(), "Count"]}
                      contentStyle={{ borderRadius: 8 }}
                    />
                    <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={36}>
                      {funnelSteps.map((_, i) => (
                        <Cell
                          key={funnelSteps[i].key}
                          fill={
                            i === 0
                              ? COLORS.connections
                              : i === 1
                                ? "#60a5fa"
                                : i === 2
                                  ? COLORS.messages
                                  : i === 3
                                    ? "#a78bfa"
                                    : i === 4
                                      ? COLORS.followUps
                                      : COLORS.responses
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-sm font-medium">Step conversion</p>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {funnelSteps.map((s, i) => {
                    if (i === 0 || s.conversionFromPrev === null) return null;
                    const prev = funnelSteps[i - 1];
                    return (
                      <li key={s.key} className="flex flex-wrap items-baseline justify-between gap-2">
                        <span>
                          {prev.name} → {s.name}
                        </span>
                        <span className="tabular-nums font-medium text-foreground">{s.conversionFromPrev}%</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rates" className="mt-6 space-y-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Connection acceptance rate</CardTitle>
                <CardDescription>
                  Overall {acceptanceRate}% — line shows the same benchmark; area reflects daily invitations (7d)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-4xl font-bold tabular-nums tracking-tight">{acceptanceRate}%</div>
                <div className="h-[140px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={acceptanceSpark} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="rate" domain={[0, 100]} width={32} tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="vol" orientation="right" width={28} hide />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const p = payload[0]?.payload as (typeof acceptanceSpark)[0];
                          return (
                            <div className="rounded-md border bg-background px-3 py-2 text-xs shadow-md">
                              <p className="font-medium">{p.label}</p>
                              <p className="text-muted-foreground">Acceptance rate: {p.rate}%</p>
                              <p className="text-muted-foreground">Invites sent: {p.volume}</p>
                            </div>
                          );
                        }}
                      />
                      <Area
                        yAxisId="vol"
                        type="monotone"
                        dataKey="volume"
                        stroke={COLORS.connections}
                        fill={COLORS.connections}
                        fillOpacity={0.12}
                      />
                      <Line
                        yAxisId="rate"
                        type="monotone"
                        dataKey="rate"
                        stroke={COLORS.connections}
                        strokeWidth={2}
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Message response rate</CardTitle>
                <CardDescription>
                  Overall {responseRate}% — line shows the benchmark; area reflects daily messages (7d)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-4xl font-bold tabular-nums tracking-tight">{responseRate}%</div>
                <div className="h-[140px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={responseSpark} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="rate" domain={[0, 100]} width={32} tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="vol" orientation="right" width={28} hide />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const p = payload[0]?.payload as (typeof responseSpark)[0];
                          return (
                            <div className="rounded-md border bg-background px-3 py-2 text-xs shadow-md">
                              <p className="font-medium">{p.label}</p>
                              <p className="text-muted-foreground">Response rate: {p.rate}%</p>
                              <p className="text-muted-foreground">Messages sent: {p.volume}</p>
                            </div>
                          );
                        }}
                      />
                      <Area
                        yAxisId="vol"
                        type="monotone"
                        dataKey="volume"
                        stroke={COLORS.messages}
                        fill={COLORS.messages}
                        fillOpacity={0.12}
                      />
                      <Line
                        yAxisId="rate"
                        type="monotone"
                        dataKey="rate"
                        stroke={COLORS.messages}
                        strokeWidth={2}
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="size-5 text-muted-foreground" aria-hidden />
                <div>
                  <CardTitle className="text-base">Safety score</CardTitle>
                  <CardDescription>Placeholder — agent behavior grading (0–100)</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-end justify-between gap-4">
                <span className={cn("text-4xl font-bold tabular-nums", safetyColor)}>{safetyScore}</span>
                <span className="text-sm text-muted-foreground">Healthy outreach band</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full transition-all", safetyBarClass)}
                  style={{ width: `${safetyScore}%` }}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
