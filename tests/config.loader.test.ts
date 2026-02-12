import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { loadConfig } from '../src/config/config.loader.js';

describe('loadConfig', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-test-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should return defaults when no config file exists', async () => {
    const config = await loadConfig(tempDir);
    expect(config.provider).toBe('claude');
    expect(config.outputDir).toBe('docs');
    expect(config.maxTokens).toBe(100_000);
    expect(config.ignore).toContain('node_modules');
  });

  it('should load config from .codearchdoc.yml', async () => {
    await writeFile(
      join(tempDir, '.codearchdoc.yml'),
      'provider: openai\nlanguage: pt-BR\noutputDir: documentation\n',
      'utf-8',
    );

    const config = await loadConfig(tempDir);
    expect(config.provider).toBe('openai');
    expect(config.language).toBe('pt-BR');
    expect(config.outputDir).toBe('documentation');
  });

  it('should override config with CLI flags', async () => {
    await writeFile(
      join(tempDir, '.codearchdoc.yml'),
      'provider: claude\n',
      'utf-8',
    );

    const config = await loadConfig(tempDir, { provider: 'deepseek' });
    expect(config.provider).toBe('deepseek');
  });

  it('should resolve environment variables in apiKey', async () => {
    process.env['TEST_API_KEY'] = 'test-key-123';
    await writeFile(
      join(tempDir, '.codearchdoc.yml'),
      'apiKey: ${TEST_API_KEY}\n',
      'utf-8',
    );

    const config = await loadConfig(tempDir);
    expect(config.apiKey).toBe('test-key-123');

    delete process.env['TEST_API_KEY'];
  });

  it('should parse maxFileSize string', async () => {
    await writeFile(
      join(tempDir, '.codearchdoc.yml'),
      'maxFileSize: 500KB\n',
      'utf-8',
    );

    const config = await loadConfig(tempDir);
    expect(config.maxFileSize).toBe(500 * 1024);
  });

  it('should prefer CLI apiKey over file config', async () => {
    await writeFile(
      join(tempDir, '.codearchdoc.yml'),
      'apiKey: ${NONEXISTENT_VAR}\n',
      'utf-8',
    );

    const config = await loadConfig(tempDir, { apiKey: 'cli-key' });
    expect(config.apiKey).toBe('cli-key');
  });
});
