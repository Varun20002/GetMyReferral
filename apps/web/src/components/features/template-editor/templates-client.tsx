"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, Braces } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  createMessageTemplate,
  deleteMessageTemplate,
  updateMessageTemplate,
} from "@/app/actions/templates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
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
import { Textarea } from "@/components/ui/textarea";

const TAB_CONFIG = [
  { value: "initial", label: "Initial Message" },
  { value: "follow_up_day3", label: "Follow-up Day 3" },
  { value: "follow_up_day7", label: "Follow-up Day 7" },
  { value: "custom", label: "Custom" },
] as const;

const STANDARD_TYPES = new Set([
  "initial",
  "follow_up_day3",
  "follow_up_day7",
]);

const VARIABLES = [
  "{first_name}",
  "{company}",
  "{job_title}",
  "{job_url}",
  "{resume_link}",
  "{your_name}",
] as const;

const PREVIEW_DATA: Record<string, string> = {
  first_name: "Alex",
  company: "Google",
  job_title: "Software Engineer",
  job_url: "https://careers.example.com/jobs/123",
  resume_link: "https://share.example.com/r/abc",
  your_name: "Jamie Chen",
};

function renderPreview(body: string): string {
  return body.replace(/\{(\w+)\}/g, (_, key: string) => PREVIEW_DATA[key] ?? `{${key}}`);
}

function tabFilter(
  type: string,
  tabValue: (typeof TAB_CONFIG)[number]["value"]
): boolean {
  if (tabValue === "custom") {
    return !STANDARD_TYPES.has(type);
  }
  return type === tabValue;
}

type TemplateRow = {
  id: string;
  name: string;
  type: string;
  body: string;
  delay_days: number | null;
  is_active: boolean;
  sort_order?: number;
};

function normalizeTemplate(row: Record<string, unknown>): TemplateRow {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    type: String(row.type ?? "custom"),
    body: String(row.body ?? ""),
    delay_days:
      row.delay_days === null || row.delay_days === undefined
        ? null
        : Number(row.delay_days),
    is_active: Boolean(row.is_active ?? true),
    sort_order:
      row.sort_order === undefined ? 0 : Number(row.sort_order),
  };
}

function VariableToolbar({
  onInsert,
}: {
  onInsert: (token: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <Braces className="size-3.5" aria-hidden />
        Insert
      </span>
      {VARIABLES.map((v) => (
        <Button
          key={v}
          type="button"
          variant="outline"
          size="sm"
          className="h-7 font-mono text-xs"
          onClick={() => onInsert(v)}
        >
          {v}
        </Button>
      ))}
    </div>
  );
}

function TemplateCard({
  template,
  showDelay,
}: {
  template: TemplateRow;
  showDelay: boolean;
}) {
  const router = useRouter();
  const bodyRef = React.useRef<HTMLTextAreaElement>(null);
  const [name, setName] = React.useState(template.name);
  const [body, setBody] = React.useState(template.body);
  const [delayDays, setDelayDays] = React.useState(
    template.delay_days ?? (template.type === "follow_up_day7" ? 7 : 3)
  );
  const [isActive, setIsActive] = React.useState(template.is_active);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setName(template.name);
    setBody(template.body);
    setDelayDays(
      template.delay_days ??
        (template.type === "follow_up_day7" ? 7 : 3)
    );
    setIsActive(template.is_active);
  }, [template]);

  function insertAtCursor(token: string) {
    const el = bodyRef.current;
    if (!el) {
      setBody((b) => b + token);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = body.slice(0, start) + token + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + token.length;
      el.setSelectionRange(pos, pos);
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const fd = new FormData();
      fd.set("name", name);
      fd.set("type", template.type);
      fd.set("body", body);
      fd.set("is_active", isActive ? "true" : "false");
      if (showDelay) {
        fd.set("delay_days", String(delayDays));
      }
      await updateMessageTemplate(template.id, fd);
      toast.success("Template saved");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this template?")) return;
    try {
      await deleteMessageTemplate(template.id);
      toast.success("Template deleted");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete");
    }
  }

  const lineCount = Math.max(1, body.split("\n").length);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 space-y-0">
        <div className="min-w-0 flex-1 space-y-2">
          <CardTitle className="text-base">Template</CardTitle>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Template name"
            className="max-w-md font-medium"
          />
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor={`active-${template.id}`} className="text-sm">
            Active
          </Label>
          <Switch
            id={`active-${template.id}`}
            checked={isActive}
            onCheckedChange={setIsActive}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showDelay ? (
          <div className="space-y-2 max-w-xs">
            <Label htmlFor={`delay-${template.id}`}>Delay (days)</Label>
            <Input
              id={`delay-${template.id}`}
              type="number"
              min={0}
              value={delayDays}
              onChange={(e) => setDelayDays(Number(e.target.value))}
            />
          </div>
        ) : null}
        <VariableToolbar onInsert={insertAtCursor} />
        <div className="flex overflow-hidden rounded-md border border-border bg-muted/30">
          <div
            className="select-none border-r border-border bg-muted/50 py-3 pl-3 pr-2 text-right font-mono text-xs leading-[1.5rem] text-muted-foreground"
            aria-hidden
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <Textarea
            ref={bodyRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className={cn(
              "min-h-[200px] flex-1 resize-y rounded-none border-0 bg-transparent font-mono text-sm leading-6 shadow-none focus-visible:ring-0"
            )}
            spellCheck={false}
          />
        </div>
        <Separator />
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Preview</p>
            <Badge variant="secondary">Sample data</Badge>
          </div>
          <div className="rounded-md border bg-background p-4 text-sm leading-relaxed whitespace-pre-wrap">
            {renderPreview(body)}
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2 border-t pt-6">
        <Button type="button" onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
        <Button type="button" variant="destructive" onClick={handleDelete}>
          <Trash2 className="mr-2 size-4" aria-hidden />
          Delete
        </Button>
      </CardFooter>
    </Card>
  );
}

export function TemplatesClient({
  initialTemplates,
}: {
  initialTemplates: Record<string, unknown>[];
}) {
  const router = useRouter();
  const templates = React.useMemo(
    () => initialTemplates.map(normalizeTemplate),
    [initialTemplates]
  );

  const [addOpen, setAddOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newType, setNewType] = React.useState<string>("initial");
  const [newBody, setNewBody] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  async function handleCreate() {
    if (!newName.trim()) {
      toast.error("Name is required");
      return;
    }
    setCreating(true);
    try {
      const fd = new FormData();
      fd.set("name", newName.trim());
      fd.set("type", newType);
      fd.set("body", newBody);
      fd.set("sort_order", "0");
      if (newType === "follow_up_day3") {
        fd.set("delay_days", "3");
      } else if (newType === "follow_up_day7") {
        fd.set("delay_days", "7");
      }
      await createMessageTemplate(fd);
      toast.success("Template created");
      setAddOpen(false);
      setNewName("");
      setNewType("initial");
      setNewBody("");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Message templates
          </h1>
          <p className="text-sm text-muted-foreground">
            Edit outreach copy. Use variables; they are filled when messages
            send.
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button type="button">
              <Plus className="mr-2 size-4" aria-hidden />
              Add template
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>New template</DialogTitle>
              <DialogDescription>
                Choose a type and draft the body. You can refine it after
                creation.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="new-name">Name</Label>
                <Input
                  id="new-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Warm intro"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="new-type">Type</Label>
                <Select value={newType} onValueChange={setNewType}>
                  <SelectTrigger id="new-type">
                    <SelectValue placeholder="Choose type" />
                  </SelectTrigger>
                  <SelectContent>
                    {TAB_CONFIG.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="new-body">Body</Label>
                <Textarea
                  id="new-body"
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  className="min-h-[160px] font-mono text-sm"
                  spellCheck={false}
                  placeholder="Hi {first_name}, …"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" onClick={handleCreate} disabled={creating}>
                {creating ? "Creating…" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="initial" className="w-full">
        <TabsList className="mb-4 h-auto w-full flex-wrap justify-start gap-1 p-1">
          {TAB_CONFIG.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="text-xs sm:text-sm">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TAB_CONFIG.map((t) => {
          const list = templates.filter((tm) => tabFilter(tm.type, t.value));
          const showDelay =
            t.value === "follow_up_day3" || t.value === "follow_up_day7";
          return (
            <TabsContent key={t.value} value={t.value} className="space-y-4">
              {list.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    No templates in this category yet. Add one with{" "}
                    <span className="font-medium text-foreground">
                      Add template
                    </span>
                    .
                  </CardContent>
                </Card>
              ) : (
                list.map((tm) => (
                  <TemplateCard
                    key={tm.id}
                    template={tm}
                    showDelay={showDelay}
                  />
                ))
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
