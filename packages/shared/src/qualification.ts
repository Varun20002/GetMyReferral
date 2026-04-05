import type { Profile } from './types';

export interface JobCandidate {
  title: string;
  experience_text: string;
  job_type: string;
}

export interface QualificationResult {
  qualified: boolean;
  reason: string | null;
}

export function qualifyJob(
  job: JobCandidate,
  profile: Profile
): QualificationResult {
  const titleLower = job.title.toLowerCase();

  const hasPassKeyword = profile.title_pass_keywords.some((kw) =>
    titleLower.includes(kw.toLowerCase())
  );
  if (!hasPassKeyword) {
    return {
      qualified: false,
      reason: `Title "${job.title}" does not contain any pass keywords`,
    };
  }

  const hasFailKeyword = profile.title_fail_keywords.some((kw) =>
    titleLower.includes(kw.toLowerCase())
  );
  if (hasFailKeyword) {
    return {
      qualified: false,
      reason: `Title "${job.title}" contains a fail keyword`,
    };
  }

  const expYears = parseExperienceYears(job.experience_text);
  if (expYears !== null && expYears > profile.max_experience_years) {
    return {
      qualified: false,
      reason: `Requires ${expYears} years experience (max: ${profile.max_experience_years})`,
    };
  }

  const jobTypeLower = job.job_type.toLowerCase();
  if (jobTypeLower.includes('contract')) {
    return { qualified: false, reason: 'Contract position' };
  }

  return { qualified: true, reason: null };
}

function parseExperienceYears(text: string): number | null {
  if (!text) return null;
  const match = text.match(/(\d+)\s*(?:\+\s*)?(?:years?|yrs?)/i);
  if (match) return parseInt(match[1], 10);

  const rangeMatch = text.match(/(\d+)\s*-\s*(\d+)\s*(?:years?|yrs?)/i);
  if (rangeMatch) return parseInt(rangeMatch[1], 10);

  return null;
}

export function renderTemplate(
  template: string,
  variables: Record<string, string>
): string {
  return template.replace(
    /\{(\w+)\}/g,
    (match, key: string) => variables[key] ?? match
  );
}
