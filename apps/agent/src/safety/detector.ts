import type { Page } from 'playwright';

export interface DetectionResult {
  type: 'captcha' | 'login_required' | 'commercial_limit' | 'restriction' | 'none';
  message: string;
}

export async function detectIssues(page: Page): Promise<DetectionResult> {
  const url = page.url();

  if (url.includes('/checkpoint') || url.includes('/challenge')) {
    return { type: 'captcha', message: 'CAPTCHA or security checkpoint detected' };
  }

  if (url.includes('/login') || url.includes('/uas/login')) {
    return { type: 'login_required', message: 'Session expired - login required' };
  }

  const pageContent = await page.content();

  if (pageContent.includes('commercial use limit') || pageContent.includes('Commercial use limit')) {
    return { type: 'commercial_limit', message: 'Commercial use limit reached - wait 24h or upgrade to Premium' };
  }

  if (pageContent.includes('restricted') || pageContent.includes('temporarily limited')) {
    return { type: 'restriction', message: 'Account may be temporarily restricted' };
  }

  return { type: 'none', message: '' };
}

export async function checkAcceptanceRate(
  totalSent: number,
  totalAccepted: number
): Promise<{ healthy: boolean; rate: number; warning?: string }> {
  if (totalSent < 10) return { healthy: true, rate: 1 };

  const rate = totalAccepted / totalSent;

  if (rate < 0.2) {
    return { healthy: false, rate, warning: 'Acceptance rate critically low (<20%). Pausing connections recommended.' };
  }
  if (rate < 0.3) {
    return { healthy: true, rate, warning: 'Acceptance rate is declining (<30%). Consider improving your profile.' };
  }

  return { healthy: true, rate };
}

export function calculateSafetyScore(metrics: {
  dailyActionsVsLimit: number;
  acceptanceRate: number;
  rampAdherence: boolean;
  sessionRegularity: boolean;
}): number {
  let score = 100;

  // Penalize high usage relative to limits
  if (metrics.dailyActionsVsLimit > 0.9) score -= 30;
  else if (metrics.dailyActionsVsLimit > 0.7) score -= 15;
  else if (metrics.dailyActionsVsLimit > 0.5) score -= 5;

  // Penalize low acceptance rate
  if (metrics.acceptanceRate < 0.2) score -= 40;
  else if (metrics.acceptanceRate < 0.3) score -= 20;
  else if (metrics.acceptanceRate < 0.5) score -= 10;

  // Penalize ramp violations
  if (!metrics.rampAdherence) score -= 15;

  // Penalize irregular sessions
  if (!metrics.sessionRegularity) score -= 10;

  return Math.max(0, Math.min(100, score));
}
