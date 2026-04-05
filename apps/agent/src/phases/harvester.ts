import type { Page } from 'playwright';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@gmr/db';
import { renderTemplate } from '@gmr/shared';
import { randomDelay, typeText } from '../safety/jitter.js';
import { detectIssues } from '../safety/detector.js';
import { RateLimiter } from '../safety/rate-limiter.js';

interface HarvesterParams {
  campaignId: string;
}

export async function runHarvester(
  page: Page,
  supabase: SupabaseClient<Database>,
  userId: string,
  userName: string,
  params: HarvesterParams
): Promise<{ messagesSent: number }> {
  const rateLimiter = new RateLimiter(supabase, userId);
  let messagesSent = 0;

  // Get accepted connections that haven't been messaged yet
  const { data: companies } = await supabase
    .from('companies')
    .select('id, name')
    .eq('campaign_id', params.campaignId)
    .in('kanban_stage', ['connections_sent', 'resume_tailored']);

  if (!companies?.length) return { messagesSent: 0 };

  // Get initial message template
  const { data: template } = await supabase
    .from('message_templates')
    .select('*')
    .eq('user_id', userId)
    .eq('type', 'initial_referral')
    .eq('is_active', true)
    .single();

  if (!template) {
    console.error('No active initial message template found');
    return { messagesSent: 0 };
  }

  for (const company of companies) {
    const { data: connections } = await supabase
      .from('connections')
      .select('*')
      .eq('company_id', company.id)
      .eq('status', 'accepted');

    if (!connections?.length) continue;

    // Get tailored resume link for this company
    const { data: tailoredResume } = await supabase
      .from('tailored_resumes')
      .select('shareable_link')
      .eq('company_id', company.id)
      .limit(1)
      .single();

    // Get a job at this company for the template
    const { data: job } = await supabase
      .from('jobs')
      .select('title, job_url')
      .eq('company_id', company.id)
      .eq('qualification_status', 'qualified')
      .limit(1)
      .single();

    for (const connection of connections) {
      const canSend = await rateLimiter.canSendMessage();
      if (!canSend.allowed) {
        console.log(`Rate limit: ${canSend.reason}`);
        return { messagesSent };
      }

      const detection = await detectIssues(page);
      if (detection.type !== 'none') {
        console.error(`Detection: ${detection.message}`);
        return { messagesSent };
      }

      // Check if already messaged
      const { data: existingMessages } = await supabase
        .from('messages')
        .select('id')
        .eq('connection_id', connection.id)
        .eq('type', 'initial');

      if (existingMessages?.length) continue;

      const firstName = connection.person_name.split(' ')[0];
      const messageText = renderTemplate(template.body, {
        first_name: firstName,
        company: company.name,
        job_title: job?.title ?? 'the open position',
        job_url: job?.job_url ?? '',
        resume_link: tailoredResume?.shareable_link ?? '',
        your_name: userName,
      });

      try {
        // Navigate to messaging
        await page.goto(`https://www.linkedin.com/messaging/thread/new/`, { waitUntil: 'domcontentloaded' });
        await randomDelay(1500, 3000);

        // Type recipient name
        const recipientInput = page.locator('input[placeholder*="Type a name"]').or(
          page.locator('input[role="combobox"]')
        );
        await recipientInput.fill('');
        await typeText({ keyboard: page.keyboard }, connection.person_name);
        await randomDelay(1500, 2500);

        // Select from dropdown
        const suggestion = page.locator('.msg-connections-typeahead__search-result').first();
        if (await suggestion.isVisible({ timeout: 3000 })) {
          await suggestion.click();
          await randomDelay(500, 1000);
        }

        // Type message
        const messageBox = page.locator('.msg-form__contenteditable, div[role="textbox"]');
        await messageBox.click();
        await randomDelay(300, 600);

        // Send message in parts (like the OpenClaw harvester does)
        const parts = messageText.split('\n\n');
        for (let i = 0; i < parts.length; i++) {
          if (i > 0) {
            await page.keyboard.press('Shift+Enter');
            await page.keyboard.press('Shift+Enter');
            await randomDelay(200, 400);
          }
          await typeText({ keyboard: page.keyboard }, parts[i]);
          await randomDelay(500, 1000);
        }

        // Click send
        const sendBtn = page.locator('button.msg-form__send-button, button[type="submit"]:has-text("Send")');
        await sendBtn.click();
        await randomDelay(1500, 3000);

        // Record message
        await supabase.from('messages').insert({
          connection_id: connection.id,
          template_id: template.id,
          message_text: messageText,
          resume_link: tailoredResume?.shareable_link,
          type: 'initial',
          status: 'sent',
          sent_at: new Date().toISOString(),
        });

        await rateLimiter.incrementDaily('messages_sent');
        messagesSent++;
        console.log(`Message sent to ${connection.person_name} at ${company.name}`);

        // Schedule follow-ups
        const { data: followUpTemplates } = await supabase
          .from('message_templates')
          .select('*')
          .eq('user_id', userId)
          .in('type', ['follow_up_day3', 'follow_up_day7'])
          .eq('is_active', true)
          .order('delay_days', { ascending: true });

        for (const fuTemplate of followUpTemplates ?? []) {
          const scheduledFor = new Date();
          scheduledFor.setDate(scheduledFor.getDate() + (fuTemplate.delay_days ?? 3));

          await supabase.from('follow_ups').insert({
            message_id: '', // Will be set when the message row is available
            connection_id: connection.id,
            template_id: fuTemplate.id,
            scheduled_for: scheduledFor.toISOString(),
            status: 'scheduled',
          });
        }
      } catch (error) {
        console.error(`Failed to message ${connection.person_name}:`, error);
      }

      await randomDelay();
    }

    // Update company stage
    if (messagesSent > 0) {
      await supabase
        .from('companies')
        .update({
          kanban_stage: 'messaged',
          messages_sent: messagesSent,
          last_activity_at: new Date().toISOString(),
        })
        .eq('id', company.id);
    }
  }

  await supabase
    .from('campaigns')
    .update({ status: 'phase3_complete' })
    .eq('id', params.campaignId);

  return { messagesSent };
}
