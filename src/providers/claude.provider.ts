import Anthropic from '@anthropic-ai/sdk';
import type { AIProvider } from './provider.interface.js';
import { estimateTokens, truncateToTokenLimit } from '../utils/token.utils.js';

export class ClaudeProvider implements AIProvider {
  readonly name = 'claude';
  private client: Anthropic;
  private model: string;
  private maxTokens: number;
  private timeout: number;

  private static readonly MAX_INPUT_TOKENS = 180_000;

  constructor(apiKey: string, model: string, maxTokens: number, timeout: number) {
    this.client = new Anthropic({ apiKey });
    this.model = model;
    this.maxTokens = maxTokens;
    this.timeout = timeout;
  }

  getMaxInputTokens(): number {
    return ClaudeProvider.MAX_INPUT_TOKENS;
  }

  async analyze(prompt: string, context: string): Promise<string> {
    const safetyMargin = 1000;

    let finalPrompt = prompt;
    const promptTokens = estimateTokens(prompt);
    if (promptTokens > ClaudeProvider.MAX_INPUT_TOKENS - safetyMargin) {
      finalPrompt = truncateToTokenLimit(prompt, ClaudeProvider.MAX_INPUT_TOKENS - safetyMargin);
    }

    const usedTokens = estimateTokens(finalPrompt);
    const availableForContext = ClaudeProvider.MAX_INPUT_TOKENS - usedTokens - safetyMargin;

    let fullPrompt: string;
    if (context && availableForContext > 500) {
      const truncatedContext = truncateToTokenLimit(context, availableForContext);
      fullPrompt = `${finalPrompt}\n\n${truncatedContext}`;
    } else {
      fullPrompt = finalPrompt;
    }

    const message = await this.client.messages.create({
      model: this.model,
      max_tokens: Math.min(this.maxTokens, 8192),
      messages: [
        {
          role: 'user',
          content: fullPrompt,
        },
      ],
    });

    const block = message.content[0];
    if (block && block.type === 'text') {
      return block.text;
    }

    return '';
  }

  async analyzeJson(prompt: string, context: string): Promise<string> {
    const safetyMargin = 1000;

    let finalPrompt = prompt;
    const promptTokens = estimateTokens(prompt);
    if (promptTokens > ClaudeProvider.MAX_INPUT_TOKENS - safetyMargin) {
      finalPrompt = truncateToTokenLimit(prompt, ClaudeProvider.MAX_INPUT_TOKENS - safetyMargin);
    }

    const usedTokens = estimateTokens(finalPrompt);
    const availableForContext = ClaudeProvider.MAX_INPUT_TOKENS - usedTokens - safetyMargin;

    let fullPrompt: string;
    if (context && availableForContext > 500) {
      const truncatedContext = truncateToTokenLimit(context, availableForContext);
      fullPrompt = `${finalPrompt}\n\n${truncatedContext}`;
    } else {
      fullPrompt = finalPrompt;
    }

    // Use assistant prefill with "{" to force JSON output from Claude
    const message = await this.client.messages.create({
      model: this.model,
      max_tokens: Math.min(this.maxTokens, 8192),
      messages: [
        { role: 'user', content: fullPrompt },
        { role: 'assistant', content: '{' },
      ],
    });

    const block = message.content[0];
    if (block && block.type === 'text') {
      // The prefill "{" is not included in the response, so we prepend it
      return '{' + block.text;
    }

    return '';
  }
}
