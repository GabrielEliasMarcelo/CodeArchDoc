import type { Config } from '../config/config.loader.js';
import type { AIProvider } from './provider.interface.js';
import { ClaudeProvider } from './claude.provider.js';
import { OpenAIProvider } from './openai.provider.js';
import { DeepSeekProvider } from './deepseek.provider.js';
import { GeminiProvider } from './gemini.provider.js';

export function createProvider(config: Config): AIProvider {
  if (!config.apiKey) {
    throw new Error(
      'API key is required. Set CODEARCHDOC_API_KEY environment variable, ' +
      'configure it in .codearchdoc.yml, or pass --api-key flag.',
    );
  }

  switch (config.provider) {
    case 'claude':
      return new ClaudeProvider(config.apiKey, config.model, config.maxTokens, config.timeout);
    case 'openai':
      return new OpenAIProvider(config.apiKey, config.model, config.maxTokens, config.timeout);
    case 'deepseek':
      return new DeepSeekProvider(config.apiKey, config.model, config.maxTokens, config.timeout);
    case 'gemini':
      return new GeminiProvider(config.apiKey, config.model, config.maxTokens, config.timeout);
    default:
      throw new Error(`Unknown provider: ${config.provider}. Use claude, openai, deepseek, or gemini.`);
  }
}
