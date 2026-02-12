import { describe, it, expect } from 'vitest';
import { createProvider } from '../src/providers/provider.factory.js';
import type { Config } from '../src/config/config.loader.js';

function makeConfig(overrides: Partial<Config> = {}): Config {
  return {
    provider: 'claude',
    apiKey: 'test-key',
    model: 'test-model',
    diagramFormat: 'mermaid',
    language: 'en-US',
    outputDir: 'docs',
    maxTokens: 100_000,
    timeout: 60_000,
    retries: 3,
    maxFileSize: 500 * 1024,
    ignore: [],
    ...overrides,
  };
}

describe('createProvider', () => {
  it('should create Claude provider', () => {
    const provider = createProvider(makeConfig({ provider: 'claude' }));
    expect(provider.name).toBe('claude');
  });

  it('should create OpenAI provider', () => {
    const provider = createProvider(makeConfig({ provider: 'openai' }));
    expect(provider.name).toBe('openai');
  });

  it('should create DeepSeek provider', () => {
    const provider = createProvider(makeConfig({ provider: 'deepseek' }));
    expect(provider.name).toBe('deepseek');
  });

  it('should throw on missing API key', () => {
    expect(() => createProvider(makeConfig({ apiKey: '' }))).toThrow('API key is required');
  });

  it('should throw on unknown provider', () => {
    expect(() =>
      createProvider(makeConfig({ provider: 'unknown' as Config['provider'] })),
    ).toThrow('Unknown provider');
  });
});
