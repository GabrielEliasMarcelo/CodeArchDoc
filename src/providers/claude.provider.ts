import Anthropic from '@anthropic-ai/sdk';
import type { AIProvider } from './provider.interface.js';

export class ClaudeProvider implements AIProvider {
  readonly name = 'claude';
  private client: Anthropic;
  private model: string;
  private maxTokens: number;
  private timeout: number;

  constructor(apiKey: string, model: string, maxTokens: number, timeout: number) {
    this.client = new Anthropic({ apiKey });
    this.model = model;
    this.maxTokens = maxTokens;
    this.timeout = timeout;
  }

  async analyze(prompt: string, context: string): Promise<string> {
    const message = await this.client.messages.create({
      model: this.model,
      max_tokens: Math.min(this.maxTokens, 8192),
      messages: [
        {
          role: 'user',
          content: `${prompt}\n\n${context}`,
        },
      ],
    });

    const block = message.content[0];
    if (block && block.type === 'text') {
      return block.text;
    }

    return '';
  }
}
