import OpenAI from 'openai';
import type { AIProvider } from './provider.interface.js';
import { estimateTokens, truncateToTokenLimit } from '../utils/token.utils.js';

export class OpenAIProvider implements AIProvider {
  readonly name = 'openai';
  private client: OpenAI;
  private model: string;
  private maxTokens: number;

  private static readonly MAX_INPUT_TOKENS = 25_000;

  constructor(apiKey: string, model: string, maxTokens: number, _timeout: number) {
    this.client = new OpenAI({ apiKey });
    this.model = model;
    this.maxTokens = maxTokens;
  }

  getMaxInputTokens(): number {
    return OpenAIProvider.MAX_INPUT_TOKENS;
  }

  async analyze(prompt: string, context: string): Promise<string> {
    const safetyMargin = 2000;

    // Truncate prompt itself if it exceeds budget (e.g. class diagram with embedded code)
    let finalPrompt = prompt;
    const promptTokens = estimateTokens(prompt);
    if (promptTokens > OpenAIProvider.MAX_INPUT_TOKENS - safetyMargin) {
      finalPrompt = truncateToTokenLimit(prompt, OpenAIProvider.MAX_INPUT_TOKENS - safetyMargin);
    }

    // Truncate context to fit remaining space
    const usedTokens = estimateTokens(finalPrompt);
    const availableForContext = OpenAIProvider.MAX_INPUT_TOKENS - usedTokens - safetyMargin;

    let fullPrompt: string;
    if (context && availableForContext > 500) {
      const truncatedContext = truncateToTokenLimit(context, availableForContext);
      fullPrompt = `${finalPrompt}\n\n${truncatedContext}`;
    } else {
      fullPrompt = finalPrompt;
    }

    const totalTokens = estimateTokens(fullPrompt);
    console.log(`[OpenAI] Sending ~${totalTokens.toLocaleString()} tokens (limit: ${OpenAIProvider.MAX_INPUT_TOKENS.toLocaleString()})`);

    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: Math.min(this.maxTokens, 8192),
      messages: [
        {
          role: 'user',
          content: fullPrompt,
        },
      ],
    });

    return response.choices[0]?.message?.content ?? '';
  }

  async analyzeJson(prompt: string, context: string): Promise<string> {
    const safetyMargin = 2000;

    let finalPrompt = prompt;
    const promptTokens = estimateTokens(prompt);
    if (promptTokens > OpenAIProvider.MAX_INPUT_TOKENS - safetyMargin) {
      finalPrompt = truncateToTokenLimit(prompt, OpenAIProvider.MAX_INPUT_TOKENS - safetyMargin);
    }

    const usedTokens = estimateTokens(finalPrompt);
    const availableForContext = OpenAIProvider.MAX_INPUT_TOKENS - usedTokens - safetyMargin;

    let fullPrompt: string;
    if (context && availableForContext > 500) {
      const truncatedContext = truncateToTokenLimit(context, availableForContext);
      fullPrompt = `${finalPrompt}\n\n${truncatedContext}`;
    } else {
      fullPrompt = finalPrompt;
    }

    const totalTokens = estimateTokens(fullPrompt);
    console.log(`[OpenAI] Sending ~${totalTokens.toLocaleString()} tokens (limit: ${OpenAIProvider.MAX_INPUT_TOKENS.toLocaleString()})`);

    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: Math.min(this.maxTokens, 8192),
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: fullPrompt,
        },
      ],
    });

    return response.choices[0]?.message?.content ?? '';
  }
}
