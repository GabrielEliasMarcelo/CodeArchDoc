import { GoogleGenerativeAI } from '@google/generative-ai';
import type { AIProvider } from './provider.interface.js';
import { estimateTokens, truncateToTokenLimit } from '../utils/token.utils.js';

export class GeminiProvider implements AIProvider {
  readonly name = 'gemini';
  private client: GoogleGenerativeAI;
  private model: string;
  private maxTokens: number;

  private static readonly MAX_INPUT_TOKENS = 30_000;

  constructor(apiKey: string, model: string, maxTokens: number, _timeout: number) {
    this.client = new GoogleGenerativeAI(apiKey);
    this.model = model;
    this.maxTokens = maxTokens;
  }

  getMaxInputTokens(): number {
    return GeminiProvider.MAX_INPUT_TOKENS;
  }

  async analyze(prompt: string, context: string): Promise<string> {
    const safetyMargin = 2000;

    let finalPrompt = prompt;
    const promptTokens = estimateTokens(prompt);
    if (promptTokens > GeminiProvider.MAX_INPUT_TOKENS - safetyMargin) {
      finalPrompt = truncateToTokenLimit(prompt, GeminiProvider.MAX_INPUT_TOKENS - safetyMargin);
    }

    const usedTokens = estimateTokens(finalPrompt);
    const availableForContext = GeminiProvider.MAX_INPUT_TOKENS - usedTokens - safetyMargin;

    let fullPrompt: string;
    if (context && availableForContext > 500) {
      const truncatedContext = truncateToTokenLimit(context, availableForContext);
      fullPrompt = `${finalPrompt}\n\n${truncatedContext}`;
    } else {
      fullPrompt = finalPrompt;
    }

    const totalTokens = estimateTokens(fullPrompt);
    console.log(`[Gemini] Sending ~${totalTokens.toLocaleString()} tokens (limit: ${GeminiProvider.MAX_INPUT_TOKENS.toLocaleString()})`);

    const genModel = this.client.getGenerativeModel({
      model: this.model,
      generationConfig: {
        maxOutputTokens: Math.min(this.maxTokens, 8192),
      },
    });

    const result = await genModel.generateContent(fullPrompt);
    const response = result.response;
    return response.text() ?? '';
  }

  async analyzeJson(prompt: string, context: string): Promise<string> {
    const safetyMargin = 2000;

    let finalPrompt = prompt;
    const promptTokens = estimateTokens(prompt);
    if (promptTokens > GeminiProvider.MAX_INPUT_TOKENS - safetyMargin) {
      finalPrompt = truncateToTokenLimit(prompt, GeminiProvider.MAX_INPUT_TOKENS - safetyMargin);
    }

    const usedTokens = estimateTokens(finalPrompt);
    const availableForContext = GeminiProvider.MAX_INPUT_TOKENS - usedTokens - safetyMargin;

    let fullPrompt: string;
    if (context && availableForContext > 500) {
      const truncatedContext = truncateToTokenLimit(context, availableForContext);
      fullPrompt = `${finalPrompt}\n\n${truncatedContext}`;
    } else {
      fullPrompt = finalPrompt;
    }

    const totalTokens = estimateTokens(fullPrompt);
    console.log(`[Gemini] Sending ~${totalTokens.toLocaleString()} tokens (limit: ${GeminiProvider.MAX_INPUT_TOKENS.toLocaleString()})`);

    const genModel = this.client.getGenerativeModel({
      model: this.model,
      generationConfig: {
        maxOutputTokens: Math.min(this.maxTokens, 8192),
        responseMimeType: 'application/json',
      },
    });

    const result = await genModel.generateContent(fullPrompt);
    return result.response.text() ?? '';
  }
}
