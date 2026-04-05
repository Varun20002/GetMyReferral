import { JITTER } from '@gmr/shared';

function gaussianRandom(mean: number, stdev: number): number {
  const u = 1 - Math.random();
  const v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return z * stdev + mean;
}

export async function randomDelay(minMs?: number, maxMs?: number): Promise<void> {
  const min = minMs ?? JITTER.min_ms;
  const max = maxMs ?? JITTER.max_ms;
  const mean = (min + max) / 2;
  const stdev = (max - min) / 4;
  const delay = Math.max(min, Math.min(max, Math.round(gaussianRandom(mean, stdev))));
  await new Promise((resolve) => setTimeout(resolve, delay));
}

export async function typingDelay(): Promise<void> {
  const delay = JITTER.typing_min_ms + Math.random() * (JITTER.typing_max_ms - JITTER.typing_min_ms);
  await new Promise((resolve) => setTimeout(resolve, Math.round(delay)));
}

export async function typeText(page: { keyboard: { type: (text: string, options?: { delay: number }) => Promise<void> } }, text: string): Promise<void> {
  const avgDelay = (JITTER.typing_min_ms + JITTER.typing_max_ms) / 2;
  await page.keyboard.type(text, { delay: avgDelay });
}
