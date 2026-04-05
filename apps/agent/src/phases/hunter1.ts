import type { Page } from 'playwright';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@gmr/db';
import { qualifyJob, type Profile } from '@gmr/shared';
import { randomDelay } from '../safety/jitter.js';
import { detectIssues } from '../safety/detector.js';
import { naturalNavigation } from '../safety/navigator.js';
import { RateLimiter } from '../safety/rate-limiter.js';

interface Hunter1Params {
  campaignId: string;
  searchUrl: string;
  maxPages?: number;
}

export async function runHunterPhase1(
  page: Page,
  supabase: SupabaseClient<Database>,
  userId: string,
  profile: Profile,
  params: Hunter1Params
): Promise<{ jobsFound: number; companiesFound: number }> {
  const rateLimiter = new RateLimiter(supabase, userId);
  let jobsFound = 0;
  let companiesFound = 0;
  const maxPages = params.maxPages ?? 10;
  const seenCompanies = new Map<string, string>();

  for (let pageNum = 0; pageNum < maxPages; pageNum++) {
    const detection = await detectIssues(page);
    if (detection.type !== 'none') {
      console.error(`Detection: ${detection.message}`);
      break;
    }

    const url = pageNum === 0
      ? params.searchUrl
      : `${params.searchUrl}&start=${pageNum * 25}`;

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await randomDelay(2000, 4000);

    // Extract job listings from the page
    const jobs = await page.evaluate(() => {
      const cards = document.querySelectorAll('.jobs-search-results__list-item, .job-card-container');
      return Array.from(cards).map((card) => {
        const titleEl = card.querySelector('.job-card-list__title, .job-card-container__link');
        const companyEl = card.querySelector('.job-card-container__primary-description, .artdeco-entity-lockup__subtitle');
        const metaEl = card.querySelector('.job-card-container__metadata-wrapper, .job-card-container__metadata-item');
        const linkEl = card.querySelector('a[href*="/jobs/view/"]') as HTMLAnchorElement;

        return {
          title: titleEl?.textContent?.trim() ?? '',
          company: companyEl?.textContent?.trim() ?? '',
          metadata: metaEl?.textContent?.trim() ?? '',
          url: linkEl?.href ?? '',
        };
      }).filter((j) => j.title && j.company);
    });

    for (const job of jobs) {
      const qualification = qualifyJob(
        { title: job.title, experience_text: job.metadata, job_type: 'full_time' },
        profile
      );

      // Get or create company
      let companyId = seenCompanies.get(job.company.toLowerCase());
      if (!companyId) {
        const slug = job.company.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const { data: existing } = await supabase
          .from('companies')
          .select('id')
          .eq('campaign_id', params.campaignId)
          .eq('slug', slug)
          .single();

        if (existing) {
          companyId = existing.id;
        } else {
          const { data: newCompany } = await supabase
            .from('companies')
            .insert({
              campaign_id: params.campaignId,
              name: job.company,
              slug,
              kanban_stage: 'qualified',
            })
            .select('id')
            .single();
          companyId = newCompany?.id;
          if (companyId) companiesFound++;
        }
        if (companyId) seenCompanies.set(job.company.toLowerCase(), companyId);
      }

      if (!companyId) continue;

      // Insert job
      await supabase.from('jobs').insert({
        company_id: companyId,
        title: job.title,
        job_url: job.url,
        experience_text: job.metadata,
        qualification_status: qualification.qualified ? 'qualified' : 'rejected',
        rejection_reason: qualification.reason,
      });

      // Update company jobs count
      try {
        await supabase
          .from('companies')
          .update({ jobs_count: jobsFound + 1 })
          .eq('id', companyId!);
      } catch {
        // best-effort counter update
      }

      jobsFound++;
      await rateLimiter.incrementDaily('jobs_scanned');
    }

    // Natural behavior: occasionally browse feed
    if (pageNum > 0 && pageNum % 3 === 0) {
      await naturalNavigation(page);
    }

    await randomDelay(3000, 6000);
  }

  // Update campaign status
  await supabase
    .from('campaigns')
    .update({ status: 'phase1_complete' })
    .eq('id', params.campaignId);

  return { jobsFound, companiesFound };
}
