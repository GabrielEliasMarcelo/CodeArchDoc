import OpenAI from 'openai';
import type { AIProvider } from './provider.interface.js';
import { estimateTokens, truncateToTokenLimit } from '../utils/token.utils.js';

export class DeepSeekProvider implements AIProvider {
  readonly name = 'deepseek';
  private client: OpenAI;
  private model: string;
  private maxTokens: number;

  private static readonly MAX_INPUT_TOKENS = 20_000;

  constructor(apiKey: string, model: string, maxTokens: number, _timeout: number) {
    this.client = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com',
    });
    this.model = model;
    this.maxTokens = maxTokens;
  }

  getMaxInputTokens(): number {
    return DeepSeekProvider.MAX_INPUT_TOKENS;
  }

  async analyze(prompt: string, context: string): Promise<string> {
    const safetyMargin = 1000;

    let finalPrompt = prompt;
    const promptTokens = estimateTokens(prompt);
    if (promptTokens > DeepSeekProvider.MAX_INPUT_TOKENS - safetyMargin) {
      finalPrompt = truncateToTokenLimit(prompt, DeepSeekProvider.MAX_INPUT_TOKENS - safetyMargin);
    }

    const usedTokens = estimateTokens(finalPrompt);
    const availableForContext = DeepSeekProvider.MAX_INPUT_TOKENS - usedTokens - safetyMargin;

    let fullPrompt: string;
    if (context && availableForContext > 500) {
      const truncatedContext = truncateToTokenLimit(context, availableForContext);
      fullPrompt = `${finalPrompt}\n\n${truncatedContext}`;
    } else {
      fullPrompt = finalPrompt;
    }

    const totalTokens = estimateTokens(fullPrompt);
    console.log(`[DeepSeek] Sending ~${totalTokens.toLocaleString()} tokens (limit: ${DeepSeekProvider.MAX_INPUT_TOKENS.toLocaleString()})`);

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
    const safetyMargin = 1000;

    let finalPrompt = prompt;
    const promptTokens = estimateTokens(prompt);
    if (promptTokens > DeepSeekProvider.MAX_INPUT_TOKENS - safetyMargin) {
      finalPrompt = truncateToTokenLimit(prompt, DeepSeekProvider.MAX_INPUT_TOKENS - safetyMargin);
    }

    const usedTokens = estimateTokens(finalPrompt);
    const availableForContext = DeepSeekProvider.MAX_INPUT_TOKENS - usedTokens - safetyMargin;

    let fullPrompt: string;
    if (context && availableForContext > 500) {
      const truncatedContext = truncateToTokenLimit(context, availableForContext);
      fullPrompt = `${finalPrompt}\n\n${truncatedContext}`;
    } else {
      fullPrompt = finalPrompt;
    }

    const totalTokens = estimateTokens(fullPrompt);
    console.log(`[DeepSeek] Sending ~${totalTokens.toLocaleString()} tokens (limit: ${DeepSeekProvider.MAX_INPUT_TOKENS.toLocaleString()})`);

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
