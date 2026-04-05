"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Copy,
  ExternalLink,
  FileText,
  Plus,
  Save,
} from "lucide-react";

import { cn } from "@/lib/utils";
import {
  createBaseResume,
  updateBaseResume,
} from "@/app/actions/resumes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type BaseResumeRow = {
  id: string;
  name: string;
  latex_source: string;
  is_default?: boolean;
  created_at?: string;
};

type TailoredRow = {
  id: string;
  company_name: string;
  compiled_pdf_url: string | null;
  shareable_link: string | null;
  changes_summary: unknown;
  created_at?: string;
};

function normalizeBase(row: Record<string, unknown>): BaseResumeRow {
  return {
    id: String(row.id),
    name: String(row.name ?? "Untitled"),
    latex_source: String(row.latex_source ?? ""),
    is_default: Boolean(row.is_default),
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

function normalizeTailored(row: Record<string, unknown>): TailoredRow {
  return {
    id: String(row.id),
    company_name: String(row.company_name ?? "Unknown"),
    compiled_pdf_url:
      row.compiled_pdf_url === null || row.compiled_pdf_url === undefined
        ? null
        : String(row.compiled_pdf_url),
    shareable_link:
      row.shareable_link === null || row.shareable_link === undefined
        ? null
        : String(row.shareable_link),
    changes_summary: row.changes_summary,
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

function formatChangesSummary(summary: unknown): string | null {
  if (summary === null || summary === undefined) return null;
  if (typeof summary === "string") return summary.trim() || null;
  if (Array.isArray(summary)) {
    const parts = summary.map((x) =>
      typeof x === "string" ? x : JSON.stringify(x)
    );
    return parts.length ? parts.join(" · ") : null;
  }
  if (typeof summary === "object") {
    try {
      return JSON.stringify(summary, null, 2);
    } catch {
      return String(summary);
    }
  }
  return String(summary);
}

function LatexEditorPanel({
  value,
  onChange,
  lineCount,
}: {
  value: string;
  onChange: (v: string) => void;
  lineCount: number;
}) {
  const [scrollTop, setScrollTop] = React.useState(0);

  return (
    <div className="flex max-h-[min(70vh,640px)] min-h-[420px] overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 shadow-inner">
      <div
        className="w-11 shrink-0 overflow-hidden border-r border-zinc-800 bg-zinc-900/80"
        aria-hidden
      >
        <div
          className="py-3 text-right font-mono text-xs leading-6 text-zinc-500"
          style={{ transform: `translateY(-${scrollTop}px)` }}
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} className="h-6 pr-2">
              {i + 1}
            </div>
          ))}
        </div>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        spellCheck={false}
        className={cn(
          "min-h-full min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent p-3 font-mono text-sm leading-6 text-zinc-100",
          "outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none"
        )}
      />
    </div>
  );
}

export function ResumeStudioClient({
  initialResumes,
  initialTailored = [],
}: {
  initialResumes: Record<string, unknown>[];
  initialTailored?: Record<string, unknown>[];
}) {
  const router = useRouter();
  const bases = React.useMemo(
    () => initialResumes.map(normalizeBase),
    [initialResumes]
  );
  const tailored = React.useMemo(
    () => initialTailored.map(normalizeTailored),
    [initialTailored]
  );

  const defaultId =
    bases.find((b) => b.is_default)?.id ?? bases[0]?.id ?? "";
  const [selectedId, setSelectedId] = React.useState(defaultId);
  const [latex, setLatex] = React.useState(
    () => bases.find((b) => b.id === defaultId)?.latex_source ?? ""
  );
  const [saving, setSaving] = React.useState(false);
  const [newOpen, setNewOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newLatex, setNewLatex] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  React.useEffect(() => {
    const b = bases.find((x) => x.id === selectedId);
    if (b) setLatex(b.latex_source);
  }, [selectedId, bases]);

  React.useEffect(() => {
    if (!selectedId && bases[0]) {
      setSelectedId(bases[0].id);
      setLatex(bases[0].latex_source);
    }
  }, [bases, selectedId]);

  const lineCount = Math.max(1, latex.split("\n").length);
  const current = bases.find((b) => b.id === selectedId);

  async function handleSave() {
    if (!selectedId) {
      toast.error("No resume selected");
      return;
    }
    setSaving(true);
    try {
      await updateBaseResume(selectedId, latex);
      toast.success("Resume saved");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreate() {
    if (!newName.trim()) {
      toast.error("Name is required");
      return;
    }
    setCreating(true);
    try {
      const fd = new FormData();
      fd.set("name", newName.trim());
      fd.set("latex_source", newLatex);
      fd.set("is_default", bases.length === 0 ? "true" : "false");
      await createBaseResume(fd);
      toast.success("Resume created");
      setNewOpen(false);
      setNewName("");
      setNewLatex("");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create");
    } finally {
      setCreating(false);
    }
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Resume studio</h1>
        <p className="text-sm text-muted-foreground">
          Edit LaTeX sources for your base resume and review tailored versions.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5 lg:gap-8">
        <div className="space-y-4 lg:col-span-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
              <Label htmlFor="resume-select" className="shrink-0 sm:w-28">
                Base resume
              </Label>
              {bases.length > 0 ? (
                <Select value={selectedId} onValueChange={setSelectedId}>
                  <SelectTrigger id="resume-select" className="w-full sm:max-w-md">
                    <SelectValue placeholder="Select a resume" />
                  </SelectTrigger>
                  <SelectContent>
                    {bases.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                        {b.is_default ? " (default)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No base resumes yet.
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Dialog open={newOpen} onOpenChange={setNewOpen}>
                <DialogTrigger asChild>
                  <Button type="button" variant="outline" size="sm">
                    <Plus className="mr-2 size-4" aria-hidden />
                    New resume
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>New base resume</DialogTitle>
                    <DialogDescription>
                      Name it and paste your LaTeX source. You can edit and save
                      after creation.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-2">
                    <div className="grid gap-2">
                      <Label htmlFor="nr-name">Name</Label>
                      <Input
                        id="nr-name"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g. Software — general"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="nr-latex">LaTeX</Label>
                      <textarea
                        id="nr-latex"
                        value={newLatex}
                        onChange={(e) => setNewLatex(e.target.value)}
                        className="min-h-[200px] w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm"
                        spellCheck={false}
                        placeholder="% \\documentclass{article} ..."
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setNewOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleCreate}
                      disabled={creating}
                    >
                      {creating ? "Creating…" : "Create"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Button
                type="button"
                size="sm"
                onClick={handleSave}
                disabled={!selectedId || saving}
              >
                <Save className="mr-2 size-4" aria-hidden />
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>

          {bases.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <FileText className="size-10 text-muted-foreground" aria-hidden />
                <p className="max-w-sm text-sm text-muted-foreground">
                  Create a base resume to start editing LaTeX here.
                </p>
                <Button type="button" onClick={() => setNewOpen(true)}>
                  <Plus className="mr-2 size-4" aria-hidden />
                  New resume
                </Button>
              </CardContent>
            </Card>
          ) : (
            <LatexEditorPanel
              value={latex}
              onChange={setLatex}
              lineCount={lineCount}
            />
          )}

          {current ? (
            <p className="text-xs text-muted-foreground">
              Editing <span className="font-medium text-foreground">{current.name}</span>
            </p>
          ) : null}
        </div>

        <div className="lg:col-span-2">
          <Tabs defaultValue="base" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="base">Base resume</TabsTrigger>
              <TabsTrigger value="tailored">Tailored versions</TabsTrigger>
            </TabsList>
            <TabsContent value="base" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Preview</CardTitle>
                  <CardDescription>
                    PDF preview requires compilation. Run the agent to compile.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex min-h-[200px] items-center justify-center rounded-md border border-dashed bg-muted/30 px-4 text-center text-sm text-muted-foreground">
                    No live PDF preview in the browser. Use the agent workflow to
                    build your PDF from this LaTeX source.
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="tailored" className="mt-4 space-y-3">
              {tailored.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    No tailored resumes yet. They appear here after the agent
                    tailors your resume per company.
                  </CardContent>
                </Card>
              ) : (
                tailored.map((t) => {
                  const diff = formatChangesSummary(t.changes_summary);
                  return (
                    <Card key={t.id}>
                      <CardHeader className="pb-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <CardTitle className="text-base">
                            {t.company_name}
                          </CardTitle>
                          {t.created_at ? (
                            <Badge variant="outline" className="font-normal">
                              {new Date(t.created_at).toLocaleDateString()}
                            </Badge>
                          ) : null}
                        </div>
                        {diff ? (
                          <>
                            <Separator className="my-2" />
                            <CardDescription className="font-mono text-xs leading-relaxed text-foreground/80 whitespace-pre-wrap">
                              {diff}
                            </CardDescription>
                          </>
                        ) : (
                          <CardDescription>No diff summary stored.</CardDescription>
                        )}
                      </CardHeader>
                      <CardContent className="flex flex-wrap gap-2 pt-0">
                        {t.compiled_pdf_url ? (
                          <Button variant="outline" size="sm" asChild>
                            <a
                              href={t.compiled_pdf_url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="mr-2 size-4" aria-hidden />
                              Open PDF
                            </a>
                          </Button>
                        ) : null}
                        {t.shareable_link ? (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => copyLink(t.shareable_link!)}
                          >
                            <Copy className="mr-2 size-4" aria-hidden />
                            Copy shareable link
                          </Button>
                        ) : null}
                        {!t.compiled_pdf_url && !t.shareable_link ? (
                          <span className="text-xs text-muted-foreground">
                            No PDF or share link yet.
                          </span>
                        ) : null}
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
