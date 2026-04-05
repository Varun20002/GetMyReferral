"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRightLeft,
  CheckCircle2,
  MessageSquare,
  MoreHorizontal,
  Reply,
  UserPlus,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Company, KanbanStage } from "@gmr/shared";
import { KANBAN_COLUMNS } from "@gmr/shared";

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "No activity yet";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "No activity yet";
  const sec = Math.floor((Date.now() - then) / 1000);
  if (sec < 45) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  if (sec < 604800) return `${Math.floor(sec / 86400)}d ago`;
  if (sec < 2_592_000) return `${Math.floor(sec / 604800)}w ago`;
  return new Date(iso).toLocaleDateString();
}

function stageLabel(stage: KanbanStage): string {
  return (
    KANBAN_COLUMNS.find((c) => c.key === stage)?.label ?? stage
  );
}

function isResumeTailoredStage(stage: KanbanStage): boolean {
  const tailoredIdx = KANBAN_COLUMNS.findIndex(
    (c) => c.key === "resume_tailored"
  );
  const currentIdx = KANBAN_COLUMNS.findIndex((c) => c.key === stage);
  if (tailoredIdx < 0 || currentIdx < 0) return false;
  return currentIdx >= tailoredIdx;
}

export type CompanyCardProps = {
  company: Company;
  onStageChange: (companyId: string, newStage: KanbanStage) => void;
};

export function CompanyCard({ company, onStageChange }: CompanyCardProps) {
  const router = useRouter();
  const [logoFailed, setLogoFailed] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);

  const logoUrl = `https://logo.clearbit.com/${company.slug}.com`;
  const initial = company.name.trim().charAt(0).toUpperCase() || "?";
  const stage = company.kanban_stage as KanbanStage;

  const jobSummary =
    company.jobs_count === 0
      ? "No roles yet"
      : `${company.jobs_count} role${company.jobs_count === 1 ? "" : "s"} found`;

  function handleCardClick() {
    router.push(`/dashboard/companies/${company.slug}`);
  }

  function handleMoveTo(newStage: KanbanStage) {
    if (newStage === stage) return;
    onStageChange(company.id, newStage);
  }

  const moveTargets = KANBAN_COLUMNS.filter((c) => c.key !== stage);

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleCardClick();
        }
      }}
      className={cn(
        "group cursor-pointer border-border/80 bg-card transition-all duration-200",
        "hover:border-border hover:shadow-md hover:-translate-y-0.5"
      )}
    >
      <CardContent className="relative space-y-3 p-4">
        <div className="absolute right-2 top-2 z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
                onClick={(e) => e.stopPropagation()}
                aria-label="Company actions"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-48"
              onClick={(e) => e.stopPropagation()}
            >
              <DropdownMenuLabel>Move to…</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {moveTargets.map((col) => (
                <DropdownMenuItem
                  key={col.key}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMoveTo(col.key as KanbanStage);
                  }}
                >
                  <ArrowRightLeft className="size-3.5 opacity-70" />
                  {col.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex gap-3 pr-7">
          <div className="relative size-11 shrink-0">
            {!logoFailed ? (
              <>
                {!logoLoaded && (
                  <Skeleton className="absolute inset-0 size-11 rounded-full" />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt=""
                  width={44}
                  height={44}
                  className={cn(
                    "size-11 rounded-full border border-border/60 bg-muted object-cover",
                    !logoLoaded && "opacity-0"
                  )}
                  onLoad={() => setLogoLoaded(true)}
                  onError={() => {
                    setLogoFailed(true);
                    setLogoLoaded(true);
                  }}
                />
              </>
            ) : (
              <div
                className="flex size-11 items-center justify-center rounded-full border border-border/60 bg-muted text-sm font-semibold text-muted-foreground"
                aria-hidden
              >
                {initial}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate font-semibold leading-tight text-foreground">
              {company.name}
            </p>
            <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">
              {jobSummary}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <UserPlus className="size-3 shrink-0 opacity-70" aria-hidden />
            <span>
              {company.connections_accepted}/{company.connections_sent}{" "}
              accepted
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="size-3 shrink-0 opacity-70" aria-hidden />
            <span>{company.messages_sent} sent</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Reply className="size-3 shrink-0 opacity-70" aria-hidden />
            <span>{company.responses_received} responses</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-[10px] font-medium">
            {stageLabel(stage)}
          </Badge>
          {isResumeTailoredStage(stage) ? (
            <span
              className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400"
              title="Resume tailored"
            >
              <CheckCircle2 className="size-3.5" aria-hidden />
              Tailored
            </span>
          ) : null}
        </div>

        <p className="text-[11px] text-muted-foreground">
          Last activity · {formatRelativeTime(company.last_activity_at)}
        </p>
      </CardContent>
    </Card>
  );
}
