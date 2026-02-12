import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { scanCodebase } from '../src/core/scanner.js';
import type { Config } from '../src/config/config.loader.js';

function makeConfig(overrides: Partial<Config> = {}): Config {
  return {
    provider: 'claude',
    apiKey: '',
    model: 'test',
    diagramFormat: 'mermaid',
    language: 'en-US',
    outputDir: 'docs',
    maxTokens: 100_000,
    timeout: 60_000,
    retries: 3,
    maxFileSize: 500 * 1024,
    ignore: ['node_modules', '.git'],
    ...overrides,
  };
}

describe('scanCodebase', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-scan-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should scan files in directory', async () => {
    await writeFile(join(tempDir, 'index.ts'), 'console.log("hello")');
    await writeFile(join(tempDir, 'util.ts'), 'export const x = 1');

    const result = await scanCodebase(tempDir, makeConfig());
    expect(result.files.length).toBe(2);
    expect(result.files.map((f) => f.relativePath)).toContain('index.ts');
    expect(result.files.map((f) => f.relativePath)).toContain('util.ts');
  });

  it('should ignore node_modules', async () => {
    await mkdir(join(tempDir, 'node_modules'), { recursive: true });
    await writeFile(join(tempDir, 'node_modules', 'pkg.js'), 'module.exports = {}');
    await writeFile(join(tempDir, 'app.ts'), 'const x = 1');

    const result = await scanCodebase(tempDir, makeConfig());
    expect(result.files.length).toBe(1);
    expect(result.files[0]!.relativePath).toBe('app.ts');
  });

  it('should ignore .env files', async () => {
    await writeFile(join(tempDir, '.env'), 'SECRET=123');
    await writeFile(join(tempDir, 'app.ts'), 'const x = 1');

    const result = await scanCodebase(tempDir, makeConfig());
    expect(result.files.length).toBe(1);
  });

  it('should skip files exceeding maxFileSize', async () => {
    await writeFile(join(tempDir, 'small.ts'), 'const x = 1');
    await writeFile(join(tempDir, 'large.ts'), 'x'.repeat(600 * 1024));

    const result = await scanCodebase(tempDir, makeConfig({ maxFileSize: 500 * 1024 }));
    expect(result.files.length).toBe(1);
    expect(result.files[0]!.relativePath).toBe('small.ts');
  });

  it('should scan subdirectories', async () => {
    await mkdir(join(tempDir, 'src'), { recursive: true });
    await writeFile(join(tempDir, 'src', 'main.ts'), 'const main = 1');

    const result = await scanCodebase(tempDir, makeConfig());
    expect(result.files.length).toBe(1);
    expect(result.files[0]!.relativePath).toMatch(/src[/\\]main\.ts/);
  });

  it('should respect .codearchdocignore', async () => {
    await writeFile(join(tempDir, '.codearchdocignore'), 'build\n*.log\n');
    await mkdir(join(tempDir, 'build'), { recursive: true });
    await writeFile(join(tempDir, 'build', 'output.js'), 'built');
    await writeFile(join(tempDir, 'error.log'), 'log');
    await writeFile(join(tempDir, 'app.ts'), 'const x = 1');

    const result = await scanCodebase(tempDir, makeConfig());
    expect(result.files.length).toBe(1);
    expect(result.files[0]!.relativePath).toBe('app.ts');
  });
});
