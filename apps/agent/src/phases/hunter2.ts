import type { Page } from 'playwright';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@gmr/db';
import { randomDelay } from '../safety/jitter.js';
import { detectIssues } from '../safety/detector.js';
import { naturalNavigation } from '../safety/navigator.js';
import { RateLimiter } from '../safety/rate-limiter.js';

interface Hunter2Params {
  campaignId: string;
  targetRole: string;
}

export async function runHunterPhase2(
  page: Page,
  supabase: SupabaseClient<Database>,
  userId: string,
  params: Hunter2Params
): Promise<{ connectionsSent: number }> {
  const rateLimiter = new RateLimiter(supabase, userId);
  let connectionsSent = 0;

  // Get qualified companies for this campaign
  const { data: companies } = await supabase
    .from('companies')
    .select('id, name, slug')
    .eq('campaign_id', params.campaignId)
    .in('kanban_stage', ['qualified', 'resume_tailored']);

  if (!companies?.length) {
    console.log('No qualified companies found for Phase 2');
    return { connectionsSent: 0 };
  }

  for (const company of companies) {
    const canSend = await rateLimiter.canSendConnection();
    if (!canSend.allowed) {
      console.log(`Rate limit: ${canSend.reason}`);
      break;
    }

    const detection = await detectIssues(page);
    if (detection.type !== 'none') {
      console.error(`Detection: ${detection.message}`);
      break;
    }

    // Search for people at this company with the target role
    const searchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(params.targetRole + ' ' + company.name)}&network=%5B%22S%22%2C%22O%22%5D`;
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded' });
    await randomDelay(2000, 4000);

    // Find connect buttons
    const people = await page.evaluate(() => {
      const results = document.querySelectorAll('.reusable-search__result-container');
      return Array.from(results).slice(0, 5).map((el) => {
        const nameEl = el.querySelector('.entity-result__title-text a span[aria-hidden="true"]');
        const titleEl = el.querySelector('.entity-result__primary-subtitle');
        const linkEl = el.querySelector('.entity-result__title-text a') as HTMLAnchorElement;
        const connectBtn = el.querySelector('button[aria-label*="Invite"]') as HTMLButtonElement;

        return {
          name: nameEl?.textContent?.trim() ?? '',
          title: titleEl?.textContent?.trim() ?? '',
          profileUrl: linkEl?.href ?? '',
          hasConnectButton: !!connectBtn,
          connectButtonLabel: connectBtn?.getAttribute('aria-label') ?? '',
        };
      }).filter((p) => p.name && p.hasConnectButton);
    });

    for (const person of people.slice(0, 3)) {
      const canSendNow = await rateLimiter.canSendConnection();
      if (!canSendNow.allowed) break;

      try {
        // Click the connect button
        const btnSelector = `button[aria-label="${person.connectButtonLabel}"]`;
        await page.click(btnSelector);
        await randomDelay(1000, 2000);

        // Click "Send without a note" if the modal appears
        const sendButton = page.locator('button[aria-label="Send without a note"]').or(
          page.locator('button:has-text("Send without a note")')
        ).or(
          page.locator('button[aria-label="Send now"]')
        );

        if (await sendButton.isVisible({ timeout: 3000 })) {
          await sendButton.click();
          await randomDelay(1000, 2000);
        }

        // Record connection
        await supabase.from('connections').insert({
          company_id: company.id,
          person_name: person.name,
          profile_url: person.profileUrl,
          role_title: person.title,
          status: 'pending_acceptance',
          degree: '2nd',
          request_sent_at: new Date().toISOString(),
        });

        await rateLimiter.incrementDaily('connections_sent');
        connectionsSent++;
        console.log(`Connection sent to ${person.name} at ${company.name}`);
      } catch (error) {
        console.error(`Failed to connect with ${person.name}:`, error);
      }

      await randomDelay();
    }

    // Update company stage
    if (connectionsSent > 0) {
      await supabase
        .from('companies')
        .update({
          kanban_stage: 'connections_sent',
          connections_sent: connectionsSent,
          last_activity_at: new Date().toISOString(),
        })
        .eq('id', company.id);
    }

    // Natural browsing between companies
    if (Math.random() > 0.5) {
      await naturalNavigation(page);
    }
  }

  await supabase
    .from('campaigns')
    .update({ status: 'phase2_complete' })
    .eq('id', params.campaignId);

  return { connectionsSent };
}
