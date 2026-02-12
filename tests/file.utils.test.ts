import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { hashFile, buildFileTree, formatFileTree } from '../src/utils/file.utils.js';

describe('hashFile', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-hash-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should return consistent hash for same content', async () => {
    const file = join(tempDir, 'test.txt');
    await writeFile(file, 'hello world');

    const hash1 = await hashFile(file);
    const hash2 = await hashFile(file);
    expect(hash1).toBe(hash2);
    expect(hash1.length).toBe(64);
  });

  it('should return different hash for different content', async () => {
    const f1 = join(tempDir, 'a.txt');
    const f2 = join(tempDir, 'b.txt');
    await writeFile(f1, 'hello');
    await writeFile(f2, 'world');

    const h1 = await hashFile(f1);
    const h2 = await hashFile(f2);
    expect(h1).not.toBe(h2);
  });
});

describe('buildFileTree', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-tree-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should list files with relative paths', async () => {
    await writeFile(join(tempDir, 'file.ts'), 'content');

    const files = await buildFileTree(tempDir, [], 1024 * 1024);
    expect(files.length).toBe(1);
    expect(files[0]!.relativePath).toBe('file.ts');
  });

  it('should ignore specified patterns', async () => {
    await mkdir(join(tempDir, 'dist'), { recursive: true });
    await writeFile(join(tempDir, 'dist', 'out.js'), 'built');
    await writeFile(join(tempDir, 'app.ts'), 'source');

    const files = await buildFileTree(tempDir, ['dist'], 1024 * 1024);
    expect(files.length).toBe(1);
    expect(files[0]!.relativePath).toBe('app.ts');
  });
});

describe('formatFileTree', () => {
  it('should format file tree with indentation', () => {
    const files = [
      { path: '/a/src/app.ts', relativePath: 'src/app.ts', size: 10 },
      { path: '/a/src/util.ts', relativePath: 'src/util.ts', size: 10 },
      { path: '/a/readme.md', relativePath: 'readme.md', size: 10 },
    ];

    const tree = formatFileTree(files);
    expect(tree).toContain('src/');
    expect(tree).toContain('app.ts');
    expect(tree).toContain('readme.md');
  });
});
