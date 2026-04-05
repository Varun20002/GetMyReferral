import OpenAI from 'openai';
import { RESUME_TAILOR_SYSTEM_PROMPT, MESSAGE_PERSONALIZE_PROMPT } from './prompts';

export type LLMProvider = 'minimax' | 'openai' | 'anthropic';

export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  model?: string;
  baseURL?: string;
}

const PROVIDER_DEFAULTS: Record<LLMProvider, { baseURL: string; model: string }> = {
  minimax: { baseURL: 'https://api.minimax.io/v1', model: 'MiniMax-M2.7' },
  openai: { baseURL: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  anthropic: { baseURL: 'https://api.anthropic.com/v1', model: 'claude-3-5-haiku-latest' },
};

export function createLLMClient(config: LLMConfig): OpenAI {
  const defaults = PROVIDER_DEFAULTS[config.provider];
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL ?? defaults.baseURL,
  });
}

async function callWithFallback(
  configs: LLMConfig[],
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  timeoutMs = 30_000
): Promise<string> {
  for (const config of configs) {
    try {
      const client = createLLMClient(config);
      const defaults = PROVIDER_DEFAULTS[config.provider];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const response = await client.chat.completions.create(
        {
          model: config.model ?? defaults.model,
          messages,
          temperature: 0.3,
          max_tokens: 4096,
        },
        { signal: controller.signal }
      );

      clearTimeout(timer);
      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error('Empty response from LLM');
      return content;
    } catch (error) {
      console.error(`LLM call failed for ${config.provider}:`, error);
      if (config === configs[configs.length - 1]) throw error;
    }
  }
  throw new Error('All LLM providers failed');
}

export async function tailorResume(
  configs: LLMConfig[],
  baseLatex: string,
  jobDescription: string
): Promise<{ latex: string; raw: string }> {
  const result = await callWithFallback(configs, [
    { role: 'system', content: RESUME_TAILOR_SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Base Resume LaTeX:\n\n${baseLatex}\n\nJob Description:\n\n${jobDescription}`,
    },
  ]);

  const latexMatch = result.match(/```(?:latex|tex)?\s*\n([\s\S]*?)\n```/);
  const latex = latexMatch ? latexMatch[1] : result;

  return { latex: latex.trim(), raw: result };
}

export async function personalizeMessage(
  configs: LLMConfig[],
  template: string,
  context: { personName: string; company: string; role: string }
): Promise<string> {
  return callWithFallback(configs, [
    { role: 'system', content: MESSAGE_PERSONALIZE_PROMPT },
    {
      role: 'user',
      content: `Template:\n${template}\n\nRecipient: ${context.personName}, ${context.role} at ${context.company}`,
    },
  ]);
}
