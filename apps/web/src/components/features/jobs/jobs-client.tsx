"use client";

import * as React from "react";
import { ExternalLink, Search } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type JobRow = Record<string, unknown> & {
  id: string;
  company_id: string;
  title: string;
  job_url: string;
  experience_text?: string;
  job_type?: string;
  qualification_status?: string;
  company_name?: string;
};

const PAGE_SIZE = 20;

const STATUS_STYLES: Record<
  string,
  { label: string; className: string }
> = {
  qualified: {
    label: "Qualified",
    className:
      "border-emerald-500/30 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200",
  },
  rejected: {
    label: "Rejected",
    className:
      "border-red-500/30 bg-red-500/15 text-red-800 dark:text-red-200",
  },
  pending: {
    label: "Pending",
    className:
      "border-amber-500/40 bg-amber-500/15 text-amber-900 dark:text-amber-100",
  },
};

function statusBadge(status: string) {
  const key = status.toLowerCase();
  const cfg = STATUS_STYLES[key] ?? STATUS_STYLES.pending;
  return (
    <Badge variant="outline" className={cn("font-medium", cfg.className)}>
      {cfg.label}
    </Badge>
  );
}

function normalizeJob(row: Record<string, unknown>): JobRow {
  return {
    ...row,
    id: String(row.id),
    company_id: String(row.company_id),
    title: String(row.title ?? ""),
    job_url: String(row.job_url ?? ""),
    experience_text:
      row.experience_text !== undefined && row.experience_text !== null
        ? String(row.experience_text)
        : "",
    job_type:
      row.job_type !== undefined && row.job_type !== null
        ? String(row.job_type)
        : "full_time",
    qualification_status:
      row.qualification_status !== undefined &&
      row.qualification_status !== null
        ? String(row.qualification_status)
        : "pending",
    company_name:
      row.company_name !== undefined && row.company_name !== null
        ? String(row.company_name)
        : "Unknown",
  };
}

export function JobsClient({ jobs }: { jobs: Record<string, unknown>[] }) {
  const rows = React.useMemo(() => jobs.map(normalizeJob), [jobs]);
  const jobTypes = React.useMemo(() => {
    const s = new Set<string>();
    for (const j of rows) {
      if (j.job_type) s.add(j.job_type);
    }
    return Array.from(s).sort();
  }, [rows]);

  const [search, setSearch] = React.useState("");
  const [qualFilter, setQualFilter] = React.useState<string>("all");
  const [typeFilter, setTypeFilter] = React.useState<string>("all");
  const [visible, setVisible] = React.useState(PAGE_SIZE);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((j) => {
      if (qualFilter !== "all") {
        if (j.qualification_status?.toLowerCase() !== qualFilter) {
          return false;
        }
      }
      if (typeFilter !== "all" && j.job_type !== typeFilter) {
        return false;
      }
      if (!q) return true;
      const company = (j.company_name ?? "").toLowerCase();
      const title = (j.title ?? "").toLowerCase();
      return company.includes(q) || title.includes(q);
    });
  }, [rows, search, qualFilter, typeFilter]);

  React.useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [search, qualFilter, typeFilter, rows.length]);

  const slice = filtered.slice(0, visible);
  const hasMore = filtered.length > visible;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Jobs</h1>
        <p className="text-sm text-muted-foreground">
          All jobs discovered across your campaigns.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
            <div className="min-w-0 flex-1 space-y-2">
              <Label htmlFor="job-search">Search</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="job-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Company or title…"
                  className="pl-9"
                />
              </div>
            </div>
            <div className="grid w-full gap-4 sm:grid-cols-2 lg:w-auto lg:min-w-[280px] lg:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="qual-filter">Qualification</Label>
                <Select value={qualFilter} onValueChange={setQualFilter}>
                  <SelectTrigger id="qual-filter">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="qualified">Qualified</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="type-filter">Job type</Label>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger id="type-filter">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {jobTypes.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
              <p className="text-sm font-medium text-foreground">
                {rows.length === 0 ? "No jobs yet" : "No matches"}
              </p>
              <p className="max-w-sm text-sm text-muted-foreground">
                {rows.length === 0
                  ? "Run a campaign or add companies to see jobs here."
                  : "Try adjusting search or filters."}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full caption-bottom text-sm">
                  <thead className="border-b bg-muted/40 [&_tr]:border-b">
                    <tr className="border-b transition-colors">
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                        Company
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                        Title
                      </th>
                      <th className="hidden h-12 px-4 text-left align-middle font-medium text-muted-foreground md:table-cell">
                        Experience
                      </th>
                      <th className="hidden h-12 px-4 text-left align-middle font-medium text-muted-foreground sm:table-cell">
                        Type
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                        Status
                      </th>
                      <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="[&_tr:last-child]:border-0">
                    {slice.map((j) => (
                      <tr
                        key={j.id}
                        className="border-b transition-colors hover:bg-muted/40"
                      >
                        <td className="p-4 align-middle font-medium">
                          {j.company_name}
                        </td>
                        <td className="max-w-[200px] truncate p-4 align-middle sm:max-w-xs">
                          {j.title}
                        </td>
                        <td className="hidden max-w-xs truncate p-4 align-middle text-muted-foreground md:table-cell">
                          {j.experience_text || "—"}
                        </td>
                        <td className="hidden p-4 align-middle capitalize sm:table-cell">
                          {(j.job_type ?? "").replace(/_/g, " ") || "—"}
                        </td>
                        <td className="p-4 align-middle">
                          {statusBadge(j.qualification_status ?? "pending")}
                        </td>
                        <td className="p-4 text-right align-middle">
                          <Button variant="ghost" size="sm" asChild>
                            <a
                              href={j.job_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="gap-1"
                            >
                              <span className="sr-only">Open job</span>
                              <ExternalLink className="size-4" aria-hidden />
                            </a>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-xs text-muted-foreground">
                  Showing {slice.length} of {filtered.length}
                  {filtered.length !== rows.length
                    ? ` (${rows.length} total)`
                    : ""}
                </p>
                {hasMore ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setVisible((v) => v + PAGE_SIZE)}
                  >
                    Show more
                  </Button>
                ) : null}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
