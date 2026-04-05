"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DEFAULT_TEMPLATES } from "@gmr/shared";

import { updateProfile, completeOnboarding } from "@/app/actions/profile";
import { createBaseResume } from "@/app/actions/resumes";
import { createMessageTemplate } from "@/app/actions/templates";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const TOTAL_STEPS = 4;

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

export default function OnboardingPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [completing, setCompleting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [primaryRole, setPrimaryRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<string>("0-1");
  const [location, setLocation] = useState("");
  const [workType, setWorkType] = useState<string>("full_time");

  const [latexSource, setLatexSource] = useState("");
  const [resumeName, setResumeName] = useState("");

  const [connectionTargetRole, setConnectionTargetRole] = useState("");
  const [templateInitial, setTemplateInitial] = useState<string>(
    DEFAULT_TEMPLATES.initial_referral
  );
  const [templateDay3, setTemplateDay3] = useState<string>(
    DEFAULT_TEMPLATES.follow_up_day3
  );
  const [templateDay7, setTemplateDay7] = useState<string>(
    DEFAULT_TEMPLATES.follow_up_day7
  );

  const validateStep = useCallback((): boolean => {
    if (step === 1) {
      if (!fullName.trim()) {
        toast.error("Please enter your full name.");
        return false;
      }
      if (!primaryRole.trim()) {
        toast.error("Please enter your primary role.");
        return false;
      }
      if (!experienceLevel) {
        toast.error("Please select your experience level.");
        return false;
      }
      if (!location.trim()) {
        toast.error("Please enter your location.");
        return false;
      }
      if (!workType) {
        toast.error("Please select a work type.");
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (!resumeName.trim()) {
        toast.error("Please enter a name for this resume.");
        return false;
      }
      if (!latexSource.trim()) {
        toast.error("Paste your LaTeX source or upload a .tex file.");
        return false;
      }
      return true;
    }
    if (step === 3) {
      if (!connectionTargetRole.trim()) {
        toast.error("Please enter the target role for connections.");
        return false;
      }
      if (!templateInitial.trim()) {
        toast.error("Initial message template cannot be empty.");
        return false;
      }
      if (!templateDay3.trim()) {
        toast.error("Day 3 follow-up template cannot be empty.");
        return false;
      }
      if (!templateDay7.trim()) {
        toast.error("Day 7 follow-up template cannot be empty.");
        return false;
      }
      return true;
    }
    return true;
  }, [
    step,
    fullName,
    primaryRole,
    experienceLevel,
    location,
    workType,
    resumeName,
    latexSource,
    connectionTargetRole,
    templateInitial,
    templateDay3,
    templateDay7,
  ]);

  const goNext = () => {
    if (!validateStep()) return;
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  const goBack = () => setStep((s) => Math.max(1, s - 1));

  const onTexFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".tex")) {
      toast.error("Please choose a .tex file.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      setLatexSource(text);
      toast.success("LaTeX loaded from file.");
    };
    reader.onerror = () => toast.error("Could not read the file.");
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleComplete = async () => {
    if (!validateStep()) return;
    setCompleting(true);
    try {
      const profileFd = new FormData();
      profileFd.append("full_name", fullName.trim());
      profileFd.append("target_roles", primaryRole.trim());
      profileFd.append("experience_level", experienceLevel);
      profileFd.append("location", location.trim());
      profileFd.append("work_type", workType);
      profileFd.append("connection_target_role", connectionTargetRole.trim());
      await updateProfile(profileFd);

      const resumeFd = new FormData();
      resumeFd.append("name", resumeName.trim());
      resumeFd.append("latex_source", latexSource);
      resumeFd.append("is_default", "true");
      await createBaseResume(resumeFd);

      const initialFd = new FormData();
      initialFd.append("name", "Initial referral");
      initialFd.append("type", "initial_referral");
      initialFd.append("body", templateInitial);
      initialFd.append("sort_order", "0");
      await createMessageTemplate(initialFd);

      const d3 = new FormData();
      d3.append("name", "Follow-up (day 3)");
      d3.append("type", "follow_up_day3");
      d3.append("body", templateDay3);
      d3.append("delay_days", "3");
      d3.append("sort_order", "1");
      await createMessageTemplate(d3);

      const d7 = new FormData();
      d7.append("name", "Follow-up (day 7)");
      d7.append("type", "follow_up_day7");
      d7.append("body", templateDay7);
      d7.append("delay_days", "7");
      d7.append("sort_order", "2");
      await createMessageTemplate(d7);

      await completeOnboarding();
      toast.success("You’re all set. Welcome to GetMyReferral!");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      toast.error(message);
    } finally {
      setCompleting(false);
    }
  };

  const progressPercent = (step / TOTAL_STEPS) * 100;

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center sm:text-left">
        <p className="text-sm font-medium text-muted-foreground">
          Step {step} of {TOTAL_STEPS}
        </p>
        <Progress value={progressPercent} className="h-2" />
      </div>

      {step === 1 && (
        <Card className="border-border/60 bg-card/90 shadow-lg backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              What role do you want?
            </CardTitle>
            <CardDescription>
              Tell us about the role you&apos;re targeting so we can tailor
              your outreach.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="full_name">Full name</Label>
              <Input
                id="full_name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Morgan"
                autoComplete="name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="primary_role">Primary role</Label>
              <Input
                id="primary_role"
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value)}
                placeholder="Product Manager Intern"
              />
            </div>
            <div className="space-y-2">
              <Label>Experience level</Label>
              <Select
                value={experienceLevel}
                onValueChange={setExperienceLevel}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select experience" />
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
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="San Francisco, CA"
              />
            </div>
            <div className="space-y-2">
              <Label>Work type</Label>
              <Select value={workType} onValueChange={setWorkType}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select work type" />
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
          </CardContent>
          <CardFooter className="flex justify-between gap-3 border-t border-border/60 bg-muted/20 pt-6">
            <div />
            <Button type="button" onClick={goNext}>
              Next
            </Button>
          </CardFooter>
        </Card>
      )}

      {step === 2 && (
        <Card className="border-border/60 bg-card/90 shadow-lg backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              Upload your resume
            </CardTitle>
            <CardDescription>
              Paste your LaTeX resume source code. We&apos;ll tailor it for
              every company.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="resume_name">Resume name</Label>
              <Input
                id="resume_name"
                value={resumeName}
                onChange={(e) => setResumeName(e.target.value)}
                placeholder="Main resume"
              />
            </div>
            <div className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Label htmlFor="latex_source">LaTeX source</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".tex,text/plain"
                  className="hidden"
                  onChange={onTexFile}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload .tex file
                </Button>
              </div>
              <Textarea
                id="latex_source"
                value={latexSource}
                onChange={(e) => setLatexSource(e.target.value)}
                placeholder="% \\documentclass{article} ..."
                rows={14}
                className={cn(
                  "min-h-[220px] resize-y font-mono text-sm",
                  "border-zinc-700 bg-zinc-950 text-zinc-100",
                  "placeholder:text-zinc-500",
                  "focus-visible:ring-zinc-600"
                )}
              />
              <p className="text-xs text-muted-foreground">
                PDF preview will be available after saving.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between gap-3 border-t border-border/60 bg-muted/20 pt-6">
            <Button type="button" variant="outline" onClick={goBack}>
              Back
            </Button>
            <Button type="button" onClick={goNext}>
              Next
            </Button>
          </CardFooter>
        </Card>
      )}

      {step === 3 && (
        <Card className="border-border/60 bg-card/90 shadow-lg backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              How do you want to reach out?
            </CardTitle>
            <CardDescription>
              Customize your connection messages. You can edit these anytime
              later.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="connection_target_role">
                Target role for connections
              </Label>
              <Input
                id="connection_target_role"
                value={connectionTargetRole}
                onChange={(e) => setConnectionTargetRole(e.target.value)}
                placeholder="Product Manager"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tmpl_initial">Initial message template</Label>
              <Textarea
                id="tmpl_initial"
                value={templateInitial}
                onChange={(e) => setTemplateInitial(e.target.value)}
                rows={8}
                className="min-h-[140px] resize-y text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tmpl_d3">Follow-up — Day 3</Label>
              <Textarea
                id="tmpl_d3"
                value={templateDay3}
                onChange={(e) => setTemplateDay3(e.target.value)}
                rows={5}
                className="min-h-[100px] resize-y text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tmpl_d7">Follow-up — Day 7</Label>
              <Textarea
                id="tmpl_d7"
                value={templateDay7}
                onChange={(e) => setTemplateDay7(e.target.value)}
                rows={5}
                className="min-h-[100px] resize-y text-sm"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-between gap-3 border-t border-border/60 bg-muted/20 pt-6">
            <Button type="button" variant="outline" onClick={goBack}>
              Back
            </Button>
            <Button type="button" onClick={goNext}>
              Next
            </Button>
          </CardFooter>
        </Card>
      )}

      {step === 4 && (
        <Card className="border-border/60 bg-card/90 shadow-lg backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              Connect your agent
            </CardTitle>
            <CardDescription>
              Install the CLI, sign in, and start the agent. Chrome will open
              for a one-time LinkedIn login.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-medium">Install</p>
              <pre
                className={cn(
                  "overflow-x-auto rounded-lg border border-border bg-zinc-950 px-4 py-3",
                  "font-mono text-sm text-zinc-100"
                )}
              >
                <code>npm install -g getmyreferral</code>
              </pre>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Authenticate</p>
              <pre
                className={cn(
                  "overflow-x-auto rounded-lg border border-border bg-zinc-950 px-4 py-3",
                  "font-mono text-sm text-zinc-100"
                )}
              >
                <code>gmr auth login</code>
              </pre>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Start the agent</p>
              <pre
                className={cn(
                  "overflow-x-auto rounded-lg border border-border bg-zinc-950 px-4 py-3",
                  "font-mono text-sm text-zinc-100"
                )}
              >
                <code>gmr agent start</code>
              </pre>
            </div>
            <p className="text-sm text-muted-foreground">
              When the browser opens, log into LinkedIn once. The agent uses
              that session to run campaigns on your behalf.
            </p>
            <div className="space-y-3 rounded-lg border border-dashed border-border/80 bg-muted/30 px-4 py-3">
              <p className="text-sm font-medium">Agent connection (preview)</p>
              <div className="flex flex-wrap gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full bg-emerald-500"
                    aria-hidden
                  />
                  <span className="text-muted-foreground">Connected</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full bg-muted-foreground/45"
                    aria-hidden
                  />
                  <span className="text-muted-foreground">Not connected</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Live status will appear here after you run the agent.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3 border-t border-border/60 bg-muted/20 pt-6 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={goBack}
              className="w-full sm:w-auto"
            >
              Back
            </Button>
            <Button
              type="button"
              onClick={handleComplete}
              disabled={completing}
              className="w-full sm:w-auto"
            >
              {completing ? "Saving…" : "Start your first campaign"}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
