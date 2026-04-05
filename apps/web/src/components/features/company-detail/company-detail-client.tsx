"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  MessageSquare,
  ScrollText,
  Send,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { KANBAN_COLUMNS } from "@gmr/shared";

function str(r: Record<string, unknown>, key: string): string {
  const v = r[key];
  return typeof v === "string" ? v : v != null ? String(v) : "";
}

function optionalIso(r: Record<string, unknown>, key: string): string | null {
  const v = r[key];
  if (v == null) return null;
  if (typeof v === "string" && v.length > 0) return v;
  return null;
}

function stageLabel(stage: string): string {
  return KANBAN_COLUMNS.find((c) => c.key === stage)?.label ?? stage;
}

function formatJobType(raw: string): string {
  if (!raw) return "—";
  return raw.replace(/_/g, " ");
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function connectionStatusStyles(status: string): {
  label: string;
  className: string;
} {
  switch (status) {
    case "accepted":
      return {
        label: "Accepted",
        className:
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
      };
    case "declined":
    case "failed":
      return {
        label: status === "declined" ? "Declined" : "Failed",
        className:
          "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400",
      };
    case "skipped":
      return {
        label: "Skipped",
        className:
          "border-muted-foreground/30 bg-muted text-muted-foreground",
      };
    case "pending_acceptance":
    default:
      return {
        label: "Pending",
        className:
          "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-400",
      };
  }
}

function messageStatusStyles(status: string): string {
  switch (status) {
    case "sent":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    case "verified":
      return "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400";
    case "failed":
      return "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400";
    case "queued":
    default:
      return "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-400";
  }
}

function messageTypeLabel(type: string): string {
  if (type === "initial") return "Initial";
  if (type.startsWith("follow_up")) return "Follow-up";
  return type.replace(/_/g, " ");
}

const TRUNCATE_LEN = 200;

export type CompanyDetailClientProps = {
  company: Record<string, unknown>;
  jobs: Record<string, unknown>[];
  connections: Record<string, unknown>[];
  messages: Record<string, unknown>[];
  followUps: Record<string, unknown>[];
  tailoredResumes: Record<string, unknown>[];
  /** When set, back control closes the parent surface instead of navigating. */
  onBack?: () => void;
  className?: string;
};

export function CompanyDetailClient({
  company,
  jobs,
  connections,
  messages,
  followUps,
  tailoredResumes,
  onBack,
  className,
}: CompanyDetailClientProps) {
  const name = str(company, "name");
  const slug = str(company, "slug");
  const stage = str(company, "kanban_stage");
  const logoUrl = slug ? `https://logo.clearbit.com/${slug}.com` : "";
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  const [logoFailed, setLogoFailed] = useState(false);

  const acceptedCount = useMemo(
    () => connections.filter((c) => str(c, "status") === "accepted").length,
    [connections]
  );

  const messagesByConnection = useMemo(() => {
    const m = new Map<string, Record<string, unknown>[]>();
    for (const msg of messages) {
      const cid = str(msg, "connection_id");
      if (!cid) continue;
      const list = m.get(cid) ?? [];
      list.push(msg);
      m.set(cid, list);
    }
    for (const [, list] of m) {
      list.sort((a, b) => {
        const ta =
          optionalIso(a, "sent_at") ?? optionalIso(a, "created_at") ?? "";
        const tb =
          optionalIso(b, "sent_at") ?? optionalIso(b, "created_at") ?? "";
        return ta.localeCompare(tb);
      });
    }
    return m;
  }, [messages]);

  const followUpsByConnection = useMemo(() => {
    const m = new Map<string, Record<string, unknown>[]>();
    for (const fu of followUps) {
      const cid = str(fu, "connection_id");
      if (!cid) continue;
      const list = m.get(cid) ?? [];
      list.push(fu);
      m.set(cid, list);
    }
    return m;
  }, [followUps]);

  const tailored = tailoredResumes[0] ?? null;

  async function copyShareable() {
    const link = tailored ? str(tailored, "shareable_link") : "";
    if (!link) {
      toast.error("No shareable link available.");
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied to clipboard.");
    } catch {
      toast.error("Could not copy link.");
    }
  }

  return (
    <div className={cn("space-y-8", className)}>
      <div className="space-y-6">
        <div>
          {onBack ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
              onClick={onBack}
            >
              <ArrowLeft className="size-4" />
              Back
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
              asChild
            >
              <Link href="/dashboard">
                <ArrowLeft className="size-4" />
                Back
              </Link>
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 gap-4">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-border/80 bg-muted">
              {!logoFailed && logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt=""
                  width={56}
                  height={56}
                  className="size-full object-cover"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <div className="flex size-full items-center justify-center text-lg font-semibold text-muted-foreground">
                  {initial}
                </div>
              )}
            </div>
            <div className="min-w-0 space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {name || "Company"}
              </h1>
              <Badge variant="outline" className="font-medium">
                {stageLabel(stage)}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-card px-3 py-1.5">
            <FileText className="size-3.5 opacity-70" aria-hidden />
            <span className="font-medium text-foreground">{jobs.length}</span>
            {jobs.length === 1 ? " job" : " jobs"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-card px-3 py-1.5">
            <Users className="size-3.5 opacity-70" aria-hidden />
            <span className="font-medium text-foreground">
              {connections.length}
            </span>
            {connections.length === 1 ? " connection" : " connections"}
            <span className="text-muted-foreground">
              ({acceptedCount} accepted)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-card px-3 py-1.5">
            <MessageSquare className="size-3.5 opacity-70" aria-hidden />
            <span className="font-medium text-foreground">
              {messages.length}
            </span>
            {messages.length === 1 ? " message" : " messages"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-card px-3 py-1.5">
            <Send className="size-3.5 opacity-70" aria-hidden />
            <span className="font-medium text-foreground">
              {followUps.length}
            </span>
            {followUps.length === 1 ? " follow-up" : " follow-ups"}
          </span>
        </div>
      </div>

      <Separator />

      <Tabs defaultValue="jobs" className="space-y-6">
        <TabsList className="h-auto flex-wrap justify-start gap-1 bg-muted/50 p-1">
          <TabsTrigger value="jobs" className="gap-1.5">
            <FileText className="size-3.5 opacity-70" />
            Jobs
          </TabsTrigger>
          <TabsTrigger value="resume" className="gap-1.5">
            <ScrollText className="size-3.5 opacity-70" />
            Resume
          </TabsTrigger>
          <TabsTrigger value="connections" className="gap-1.5">
            <Users className="size-3.5 opacity-70" />
            Connections
          </TabsTrigger>
          <TabsTrigger value="messages" className="gap-1.5">
            <MessageSquare className="size-3.5 opacity-70" />
            Messages
          </TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="mt-0 space-y-4 outline-none">
          {jobs.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No jobs recorded for this company yet.
              </CardContent>
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <CardHeader className="border-b border-border/80 py-4">
                <CardTitle className="text-base">Open roles</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/80">
                  {jobs.map((job) => {
                    const q = str(job, "qualification_status");
                    const qualified = q === "qualified";
                    const rejected = q === "rejected";
                    const jobUrl = str(job, "job_url");
                    return (
                      <div
                        key={str(job, "id")}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="font-medium text-foreground">
                            {str(job, "title") || "Untitled role"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {str(job, "experience_text") || "—"} ·{" "}
                            {formatJobType(str(job, "job_type"))}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {qualified ? (
                            <Badge
                              className={cn(
                                "border font-medium",
                                "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              )}
                            >
                              Qualified
                            </Badge>
                          ) : rejected ? (
                            <Badge
                              className={cn(
                                "border font-medium",
                                "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400"
                              )}
                            >
                              Rejected
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="font-medium">
                              Pending
                            </Badge>
                          )}
                          {jobUrl ? (
                            <Button variant="outline" size="sm" asChild>
                              <a
                                href={jobUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="gap-1.5"
                              >
                                View posting
                                <ExternalLink className="size-3.5" />
                              </a>
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="resume" className="mt-0 space-y-4 outline-none">
          {tailored ? (
            <div className="space-y-4">
              <Card>
                <CardHeader className="border-b border-border/80 py-4">
                  <CardTitle className="text-base">Tailored resume</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-6">
                  <div className="flex flex-wrap gap-2">
                    {str(tailored, "compiled_pdf_url") ? (
                      <Button variant="default" size="sm" asChild>
                        <a
                          href={str(tailored, "compiled_pdf_url")}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gap-1.5"
                        >
                          Open PDF
                          <ExternalLink className="size-3.5" />
                        </a>
                      </Button>
                    ) : (
                      <Badge variant="secondary">PDF not ready</Badge>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={copyShareable}
                      disabled={!str(tailored, "shareable_link")}
                    >
                      <Copy className="size-3.5" />
                      Copy shareable link
                    </Button>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="border-b border-border/80 py-4">
                  <CardTitle className="text-base">Changes summary</CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <ScrollArea className="max-h-72 rounded-md border border-border/80 bg-muted/30">
                    <pre className="p-4 text-xs leading-relaxed">
                      {JSON.stringify(
                        tailored.changes_summary ?? null,
                        null,
                        2
                      )}
                    </pre>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
                <p className="text-sm text-muted-foreground">
                  No tailored resume yet.
                </p>
                <Button asChild>
                  <Link href="/dashboard">Tailor Resume</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent
          value="connections"
          className="mt-0 space-y-4 outline-none"
        >
          {connections.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No connections yet.
              </CardContent>
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <CardHeader className="border-b border-border/80 py-4">
                <CardTitle className="text-base">People</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/80">
                  {connections.map((conn) => {
                    const personName = str(conn, "person_name");
                    const letter =
                      personName.trim().charAt(0).toUpperCase() || "?";
                    const st = connectionStatusStyles(str(conn, "status"));
                    return (
                      <div
                        key={str(conn, "id")}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Avatar className="size-10 border border-border/60">
                            <AvatarImage
                              src={str(conn, "profile_url")}
                              alt=""
                            />
                            <AvatarFallback className="text-sm font-medium">
                              {letter}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="font-medium text-foreground">
                              {personName || "Unknown"}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {str(conn, "role_title") || "—"}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 sm:items-end sm:text-right">
                          <Badge
                            variant="outline"
                            className={cn("w-fit font-medium", st.className)}
                          >
                            {st.label}
                          </Badge>
                          <p className="text-xs text-muted-foreground">
                            Request ·{" "}
                            {formatDateTime(
                              optionalIso(conn, "request_sent_at")
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Accepted ·{" "}
                            {formatDateTime(optionalIso(conn, "accepted_at"))}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="messages" className="mt-0 space-y-4 outline-none">
          {connections.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No messages yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {connections.map((conn) => {
                const cid = str(conn, "id");
                const connMessages = messagesByConnection.get(cid) ?? [];
                const connFollowUps = followUpsByConnection.get(cid) ?? [];
                const personName = str(conn, "person_name");

                return (
                  <Card key={cid}>
                    <CardHeader className="border-b border-border/80 py-4">
                      <CardTitle className="text-base">{personName}</CardTitle>
                      <p className="text-sm font-normal text-muted-foreground">
                        {str(conn, "role_title") || "—"}
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-4">
                      {connMessages.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No messages for this connection.
                        </p>
                      ) : (
                        <ul className="relative space-y-4 border-l border-border/80 pl-4">
                          {connMessages.map((msg) => (
                            <MessageTimelineItem key={str(msg, "id")} msg={msg} />
                          ))}
                        </ul>
                      )}

                      {connFollowUps.some((fu) => {
                        const sched = optionalIso(fu, "scheduled_for");
                        if (!sched) return false;
                        const t = new Date(sched).getTime();
                        return (
                          !Number.isNaN(t) &&
                          t > Date.now() &&
                          str(fu, "status") === "scheduled"
                        );
                      }) ? (
                        <div className="rounded-md border border-dashed border-border/80 bg-muted/20 p-3">
                          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Upcoming for this connection
                          </p>
                          <ul className="space-y-1 text-sm text-muted-foreground">
                            {connFollowUps
                              .filter((fu) => {
                                const sched = optionalIso(fu, "scheduled_for");
                                if (!sched) return false;
                                const t = new Date(sched).getTime();
                                return (
                                  !Number.isNaN(t) &&
                                  t > Date.now() &&
                                  str(fu, "status") === "scheduled"
                                );
                              })
                              .map((fu) => (
                                <li key={str(fu, "id")}>
                                  Follow-up ·{" "}
                                  {formatDateTime(
                                    optionalIso(fu, "scheduled_for")
                                  )}
                                </li>
                              ))}
                          </ul>
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function MessageTimelineItem({ msg }: { msg: Record<string, unknown> }) {
  const [open, setOpen] = useState(false);
  const text = str(msg, "message_text");
  const long = text.length > TRUNCATE_LEN;
  const shown = open || !long ? text : `${text.slice(0, TRUNCATE_LEN)}…`;
  const type = str(msg, "type");
  const status = str(msg, "status");
  const sent =
    optionalIso(msg, "sent_at") ?? optionalIso(msg, "created_at");

  return (
    <li className="relative pl-2">
      <span
        className="absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-background bg-primary"
        aria-hidden
      />
      <div className="space-y-2 rounded-lg border border-border/80 bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="font-medium">
            {messageTypeLabel(type)}
          </Badge>
          <Badge
            variant="outline"
            className={cn("font-medium", messageStatusStyles(status))}
          >
            {status || "—"}
          </Badge>
          <span className="ml-auto text-xs text-muted-foreground">
            {formatDateTime(sent)}
          </span>
        </div>
        <p className="whitespace-pre-wrap text-sm text-foreground">{shown}</p>
        {long ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1 px-2 text-xs"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? (
              <>
                Show less
                <ChevronUp className="size-3.5" />
              </>
            ) : (
              <>
                Show more
                <ChevronDown className="size-3.5" />
              </>
            )}
          </Button>
        ) : null}
      </div>
    </li>
  );
}
