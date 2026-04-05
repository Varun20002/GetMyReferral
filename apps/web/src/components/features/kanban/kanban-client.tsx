"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { Building2, MessageSquare, Plus, Reply, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { updateCompanyStage } from "@/app/actions/companies";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { Company, KanbanStage } from "@gmr/shared";
import { KANBAN_COLUMNS } from "@gmr/shared";

import { CompanyCard } from "./company-card";

export type KanbanClientProps = {
  initialData: Record<string, Company[] | undefined | null>;
};

function normalizeCompany(c: Company): Company {
  return {
    ...c,
    kanban_stage: c.kanban_stage as KanbanStage,
  };
}

export function KanbanClient({ initialData }: KanbanClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const skipInitialSync = useRef(true);
  const [data, setData] = useState<Record<KanbanStage, Company[]>>(() => {
    const next = {} as Record<KanbanStage, Company[]>;
    for (const col of KANBAN_COLUMNS) {
      const key = col.key as KanbanStage;
      const list = initialData[col.key];
      next[key] = (list ?? []).map(normalizeCompany);
    }
    return next;
  });

  useEffect(() => {
    if (skipInitialSync.current) {
      skipInitialSync.current = false;
      return;
    }
    const next = {} as Record<KanbanStage, Company[]>;
    for (const col of KANBAN_COLUMNS) {
      const key = col.key as KanbanStage;
      const list = initialData[col.key];
      next[key] = (list ?? []).map(normalizeCompany);
    }
    setData(next);
  }, [initialData]);

  const totals = useMemo(() => {
    let total = 0;
    let messagesSent = 0;
    let responses = 0;
    for (const col of KANBAN_COLUMNS) {
      const list = data[col.key as KanbanStage] ?? [];
      total += list.length;
      for (const c of list) {
        messagesSent += c.messages_sent;
        responses += c.responses_received;
      }
    }
    return { total, messagesSent, responses };
  }, [data]);

  const handleStageChange = useCallback(
    (companyId: string, newStage: KanbanStage) => {
      let moved: Company | null = null;
      let fromStage: KanbanStage | null = null;

      setData((prev) => {
        const next = { ...prev };
        for (const col of KANBAN_COLUMNS) {
          const key = col.key as KanbanStage;
          const idx = prev[key]?.findIndex((c) => c.id === companyId) ?? -1;
          if (idx >= 0) {
            fromStage = key;
            moved = prev[key]![idx]!;
            next[key] = prev[key]!.filter((c) => c.id !== companyId);
            break;
          }
        }
        if (moved && fromStage) {
          const updated = { ...moved, kanban_stage: newStage };
          next[newStage] = [updated, ...(next[newStage] ?? [])];
        }
        return next;
      });

      startTransition(async () => {
        try {
          await updateCompanyStage(companyId, newStage);
          router.refresh();
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : "Could not update stage"
          );
          if (moved && fromStage) {
            setData((prev) => {
              const next = { ...prev };
              const without = (next[newStage] ?? []).filter(
                (c) => c.id !== companyId
              );
              next[newStage] = without;
              const back = { ...moved!, kanban_stage: fromStage! };
              next[fromStage!] = [back, ...(next[fromStage!] ?? [])];
              return next;
            });
          }
        }
      });
    },
    [router]
  );

  const isEmpty = totals.total === 0;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Pipeline
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Track outreach by stage
          </p>
        </div>

        {!isEmpty ? (
          <div className="flex flex-wrap items-center justify-center gap-3 sm:flex-1 sm:justify-center">
            <Badge variant="secondary" className="gap-1.5 px-3 py-1 font-normal">
              <Building2 className="size-3.5 opacity-70" aria-hidden />
              {totals.total} compan{totals.total === 1 ? "y" : "ies"}
            </Badge>
            <Badge variant="secondary" className="gap-1.5 px-3 py-1 font-normal">
              <MessageSquare className="size-3.5 opacity-70" aria-hidden />
              {totals.messagesSent} msgs sent
            </Badge>
            <Badge variant="secondary" className="gap-1.5 px-3 py-1 font-normal">
              <Reply className="size-3.5 opacity-70" aria-hidden />
              {totals.responses} responses
            </Badge>
          </div>
        ) : (
          <div className="hidden flex-1 sm:block" aria-hidden />
        )}

        <Button
          asChild
          className={cn("shrink-0 gap-2", isPending && "pointer-events-none opacity-70")}
        >
          <Link href="/dashboard/campaigns/new">
            <Plus className="size-4" aria-hidden />
            New Campaign
          </Link>
        </Button>
      </header>

      {isEmpty ? (
        <Card className="border-dashed bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-muted">
              <Sparkles className="size-7 text-muted-foreground" aria-hidden />
            </div>
            <div className="max-w-md space-y-2">
              <p className="text-lg font-semibold text-foreground">
                Your pipeline is empty
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                No companies in your pipeline yet. Start a campaign to discover
                jobs.
              </p>
            </div>
            <Button asChild className="gap-2">
              <Link href="/dashboard/campaigns/new">
                <Plus className="size-4" aria-hidden />
                New Campaign
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="w-full pb-3">
          <div className="flex w-max gap-4 pr-4 pt-1">
            {KANBAN_COLUMNS.map((col) => {
              const key = col.key as KanbanStage;
              const companies = data[key] ?? [];
              return (
                <div
                  key={col.key}
                  className="flex w-[min(100vw-4rem,320px)] shrink-0 flex-col overflow-hidden rounded-xl border border-border/80 bg-muted/20 shadow-sm"
                >
                  <div
                    className={cn(
                      col.color,
                      "flex items-center justify-between gap-2 px-3 py-2.5 text-white shadow-sm"
                    )}
                  >
                    <span className="truncate text-sm font-semibold leading-none">
                      {col.label}
                    </span>
                    <Badge
                      variant="secondary"
                      className="h-6 min-w-6 justify-center border-0 bg-white/20 px-2 text-xs font-semibold text-white hover:bg-white/25"
                    >
                      {companies.length}
                    </Badge>
                  </div>
                  <ScrollArea className="min-h-[min(480px,calc(100vh-16rem))] max-h-[calc(100vh-16rem)]">
                    <div className="space-y-3 p-3">
                      {companies.map((company) => (
                        <CompanyCard
                          key={company.id}
                          company={company}
                          onStageChange={handleStageChange}
                        />
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              );
            })}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      )}
    </div>
  );
}
