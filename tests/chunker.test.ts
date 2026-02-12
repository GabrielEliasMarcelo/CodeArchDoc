import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { chunkFiles } from '../src/core/chunker.js';
import type { FileEntry } from '../src/utils/file.utils.js';

describe('chunkFiles', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-chunk-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should create a single chunk for small files', async () => {
    const f1 = join(tempDir, 'a.ts');
    const f2 = join(tempDir, 'b.ts');
    await writeFile(f1, 'const a = 1;');
    await writeFile(f2, 'const b = 2;');

    const files: FileEntry[] = [
      { path: f1, relativePath: 'a.ts', size: 12 },
      { path: f2, relativePath: 'b.ts', size: 12 },
    ];

    const chunks = await chunkFiles(files);
    expect(chunks.length).toBe(1);
    expect(chunks[0]!.files.length).toBe(2);
  });

  it('should split into multiple chunks when exceeding max tokens', async () => {
    const f1 = join(tempDir, 'big1.ts');
    const f2 = join(tempDir, 'big2.ts');
    const content = 'x'.repeat(1000);
    await writeFile(f1, content);
    await writeFile(f2, content);

    const files: FileEntry[] = [
      { path: f1, relativePath: 'big1.ts', size: 1000 },
      { path: f2, relativePath: 'big2.ts', size: 1000 },
    ];

    // Very small max tokens to force splitting
    const chunks = await chunkFiles(files, 300);
    expect(chunks.length).toBe(2);
  });

  it('should group files by module directory', async () => {
    const srcDir = join(tempDir, 'src');
    const libDir = join(tempDir, 'lib');
    const { mkdir } = await import('node:fs/promises');
    await mkdir(srcDir, { recursive: true });
    await mkdir(libDir, { recursive: true });

    await writeFile(join(srcDir, 'app.ts'), 'const app = 1');
    await writeFile(join(libDir, 'util.ts'), 'const util = 1');

    const files: FileEntry[] = [
      { path: join(srcDir, 'app.ts'), relativePath: 'src/app.ts', size: 13 },
      { path: join(libDir, 'util.ts'), relativePath: 'lib/util.ts', size: 14 },
    ];

    const chunks = await chunkFiles(files);
    expect(chunks.length).toBe(2);
  });

  it('should include file content in chunks', async () => {
    const f = join(tempDir, 'content.ts');
    await writeFile(f, 'export const hello = "world";');

    const files: FileEntry[] = [
      { path: f, relativePath: 'content.ts', size: 28 },
    ];

    const chunks = await chunkFiles(files);
    expect(chunks[0]!.content).toContain('hello');
    expect(chunks[0]!.content).toContain('content.ts');
  });
});
