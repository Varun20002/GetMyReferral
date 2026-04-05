import { getMessageTemplates } from "@/app/actions/templates";
import { TemplatesClient } from "@/components/features/template-editor/templates-client";

export default async function TemplatesPage() {
  const templates = await getMessageTemplates();
  return (
    <TemplatesClient initialTemplates={templates as Record<string, unknown>[]} />
  );
}
