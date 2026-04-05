import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@gmr/db';
import { tailorResume, type LLMConfig } from '@gmr/ai';
import { compileLatex } from './compile.js';

const MAX_RETRIES = 3;

interface TailorResult {
  latex: string;
  pdfBuffer: Buffer;
  changesSummary: string;
}

export async function tailorAndCompileResume(
  supabase: SupabaseClient<Database>,
  llmConfigs: LLMConfig[],
  baseLatex: string,
  jobDescription: string,
  companyId: string,
  jobId: string,
  baseResumeId: string
): Promise<TailorResult> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      // Get tailored LaTeX from LLM
      const { latex: tailoredLatex, raw } = await tailorResume(llmConfigs, baseLatex, jobDescription);

      // Attempt compilation
      let pdfBuffer: Buffer;
      try {
        pdfBuffer = await compileLatex(tailoredLatex);
      } catch (compileError) {
        if (attempt < MAX_RETRIES - 1) {
          console.warn(`Compilation failed (attempt ${attempt + 1}), retrying with error context...`);
          // Retry with error message as context for the LLM
          const errorMsg = compileError instanceof Error ? compileError.message : String(compileError);
          const { latex: fixedLatex } = await tailorResume(
            llmConfigs,
            baseLatex,
            `${jobDescription}\n\nPREVIOUS ATTEMPT FAILED TO COMPILE. Error: ${errorMsg}\nPlease fix the LaTeX errors and try again.`
          );
          pdfBuffer = await compileLatex(fixedLatex);
          // Use the fixed version
          return {
            latex: fixedLatex,
            pdfBuffer,
            changesSummary: raw,
          };
        }
        throw compileError;
      }

      // Upload PDF to Supabase Storage
      const fileName = `tailored_${companyId}_${Date.now()}.pdf`;
      const { error: uploadError } = await supabase.storage
        .from('resumes')
        .upload(fileName, pdfBuffer, { contentType: 'application/pdf' });

      if (uploadError) {
        console.error('Failed to upload PDF:', uploadError);
      }

      const { data: urlData } = supabase.storage
        .from('resumes')
        .getPublicUrl(fileName);

      const shareableLink = urlData?.publicUrl ?? null;

      // Save tailored resume to database
      await supabase.from('tailored_resumes').insert({
        company_id: companyId,
        job_id: jobId,
        base_resume_id: baseResumeId,
        latex_source: tailoredLatex,
        compiled_pdf_url: shareableLink,
        shareable_link: shareableLink,
        changes_summary: { raw },
      });

      return {
        latex: tailoredLatex,
        pdfBuffer,
        changesSummary: raw,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`Tailor attempt ${attempt + 1} failed:`, lastError.message);
    }
  }

  throw new Error(`Resume tailoring failed after ${MAX_RETRIES} attempts: ${lastError?.message}`);
}
