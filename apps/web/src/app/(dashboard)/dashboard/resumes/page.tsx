import { getBaseResumes } from "@/app/actions/resumes";
import { createClient } from "@/lib/supabase/server";
import { ResumeStudioClient } from "@/components/features/resume-editor/resume-studio-client";

export default async function ResumesPage() {
  const resumes = await getBaseResumes();
  const supabase = await createClient();
  const { data: tailoredRows } = await supabase
    .from("tailored_resumes")
    .select(
      "id, company_id, job_id, base_resume_id, compiled_pdf_url, shareable_link, changes_summary, created_at, companies(name)"
    )
    .order("created_at", { ascending: false });

  const tailored = (tailoredRows ?? []).map((row) => {
    const r = row as {
      id: string;
      company_id: string;
      job_id: string | null;
      base_resume_id: string;
      compiled_pdf_url: string | null;
      shareable_link: string | null;
      changes_summary: unknown;
      created_at: string;
      companies: { name: string } | null;
    };
    return {
      id: r.id,
      company_id: r.company_id,
      job_id: r.job_id,
      base_resume_id: r.base_resume_id,
      compiled_pdf_url: r.compiled_pdf_url,
      shareable_link: r.shareable_link,
      changes_summary: r.changes_summary,
      created_at: r.created_at,
      company_name: r.companies?.name ?? "Unknown",
    };
  });

  return (
    <ResumeStudioClient
      initialResumes={resumes as Record<string, unknown>[]}
      initialTailored={tailored as Record<string, unknown>[]}
    />
  );
}
