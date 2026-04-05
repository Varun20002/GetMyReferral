import type { Page } from 'playwright';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@gmr/db';
import { renderTemplate } from '@gmr/shared';
import { randomDelay, typeText } from '../safety/jitter.js';
import { detectIssues } from '../safety/detector.js';
import { RateLimiter } from '../safety/rate-limiter.js';

export async function runFollowUps(
  page: Page,
  supabase: SupabaseClient<Database>,
  userId: string,
  userName: string
): Promise<{ followUpsSent: number }> {
  const rateLimiter = new RateLimiter(supabase, userId);
  let followUpsSent = 0;

  const now = new Date().toISOString();
  const { data: dueFollowUps } = await supabase
    .from('follow_ups')
    .select('*')
    .eq('status', 'scheduled')
    .lte('scheduled_for', now)
    .order('scheduled_for', { ascending: true });

  if (!dueFollowUps?.length) {
    console.log('No follow-ups due');
    return { followUpsSent: 0 };
  }

  for (const followUp of dueFollowUps) {
    const canSend = await rateLimiter.canSendFollowUp();
    if (!canSend.allowed) {
      console.log(`Rate limit: ${canSend.reason}`);
      break;
    }

    const detection = await detectIssues(page);
    if (detection.type !== 'none') {
      console.error(`Detection: ${detection.message}`);
      break;
    }

    const { data: connection } = await supabase
      .from('connections')
      .select('*')
      .eq('id', followUp.connection_id)
      .single();

    const { data: template } = followUp.template_id
      ? await supabase
          .from('message_templates')
          .select('*')
          .eq('id', followUp.template_id)
          .single()
      : { data: null };

    if (!connection || !template) continue;

    const { data: company } = await supabase
      .from('companies')
      .select('name')
      .eq('id', connection.company_id)
      .single();

    const { data: job } = await supabase
      .from('jobs')
      .select('title, job_url')
      .eq('company_id', connection.company_id)
      .eq('qualification_status', 'qualified')
      .limit(1)
      .single();

    const firstName = connection.person_name.split(' ')[0];
    const messageText = renderTemplate(template.body, {
      first_name: firstName,
      company: company?.name ?? '',
      job_title: job?.title ?? '',
      job_url: job?.job_url ?? '',
      resume_link: '',
      your_name: userName,
    });

    try {
      await page.goto('https://www.linkedin.com/messaging/', {
        waitUntil: 'domcontentloaded',
      });
      await randomDelay(2000, 4000);

      const searchBox = page.locator('input[placeholder*="Search messages"]');
      if (await searchBox.isVisible({ timeout: 3000 })) {
        await searchBox.fill('');
        await typeText({ keyboard: page.keyboard }, connection.person_name);
        await randomDelay(1500, 2500);

        const convoResult = page.locator('.msg-conversation-listitem').first();
        if (await convoResult.isVisible({ timeout: 3000 })) {
          await convoResult.click();
          await randomDelay(1000, 2000);
        }
      }

      const messageBox = page.locator(
        '.msg-form__contenteditable, div[role="textbox"]'
      );
      await messageBox.click();
      await randomDelay(300, 600);
      await typeText({ keyboard: page.keyboard }, messageText);
      await randomDelay(500, 1000);

      const sendBtn = page.locator(
        'button.msg-form__send-button, button[type="submit"]:has-text("Send")'
      );
      await sendBtn.click();
      await randomDelay(1500, 3000);

      await supabase
        .from('follow_ups')
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('id', followUp.id);

      await rateLimiter.incrementDaily('follow_ups_sent');
      followUpsSent++;
      console.log(`Follow-up sent to ${connection.person_name}`);
    } catch (error) {
      console.error(`Failed follow-up to ${connection.person_name}:`, error);
    }

    await randomDelay();
  }

  return { followUpsSent };
}
