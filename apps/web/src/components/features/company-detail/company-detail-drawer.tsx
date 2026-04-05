"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { CompanyDetailClient } from "@/components/features/company-detail/company-detail-client";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type CompanyDetailDrawerProps = Omit<
  ComponentProps<typeof CompanyDetailClient>,
  "onBack" | "className"
> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
};

export function CompanyDetailDrawer({
  open,
  onOpenChange,
  className,
  company,
  jobs,
  connections,
  messages,
  followUps,
  tailoredResumes,
}: CompanyDetailDrawerProps) {
  const slug =
    typeof company.slug === "string" && company.slug.length > 0
      ? company.slug
      : "";
  const title =
    typeof company.name === "string" && company.name.length > 0
      ? company.name
      : "Company";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn(
          "flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl",
          className
        )}
      >
        <SheetHeader className="sr-only">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            Pipeline overview for {title}
          </SheetDescription>
        </SheetHeader>

        <div className="flex shrink-0 items-center justify-end border-b border-border/80 px-4 py-2">
          {slug ? (
            <Button variant="ghost" size="sm" className="gap-1.5" asChild>
              <Link href={`/dashboard/companies/${slug}`}>
                Open full page
                <ExternalLink className="size-3.5 opacity-70" />
              </Link>
            </Button>
          ) : null}
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="p-6 pb-10">
            <CompanyDetailClient
              company={company}
              jobs={jobs}
              connections={connections}
              messages={messages}
              followUps={followUps}
              tailoredResumes={tailoredResumes}
              onBack={() => onOpenChange(false)}
            />
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
