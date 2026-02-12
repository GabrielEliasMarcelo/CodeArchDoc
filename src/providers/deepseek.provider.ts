import OpenAI from 'openai';
import type { AIProvider } from './provider.interface.js';

export class DeepSeekProvider implements AIProvider {
  readonly name = 'deepseek';
  private client: OpenAI;
  private model: string;
  private maxTokens: number;

  constructor(apiKey: string, model: string, maxTokens: number, _timeout: number) {
    this.client = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com',
    });
    this.model = model;
    this.maxTokens = maxTokens;
  }

  async analyze(prompt: string, context: string): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: Math.min(this.maxTokens, 8192),
      messages: [
        {
          role: 'user',
          content: `${prompt}\n\n${context}`,
        },
      ],
    });

    return response.choices[0]?.message?.content ?? '';
  }
}
