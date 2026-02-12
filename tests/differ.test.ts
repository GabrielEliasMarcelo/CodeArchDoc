import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { diffFiles, buildHashMap } from '../src/core/differ.js';
import { hashFile, type FileEntry } from '../src/utils/file.utils.js';
import type { CacheData } from '../src/core/cache.js';

describe('diffFiles', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-diff-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should detect new files (empty cache)', async () => {
    const filePath = join(tempDir, 'new.ts');
    await writeFile(filePath, 'const x = 1');

    const files: FileEntry[] = [{ path: filePath, relativePath: 'new.ts', size: 11 }];
    const cache: CacheData = { version: '1.0.0', lastRun: '', files: {} };

    const diff = await diffFiles(files, cache);
    expect(diff.added.length).toBe(1);
    expect(diff.changed.length).toBe(0);
    expect(diff.removed.length).toBe(0);
  });

  it('should detect changed files', async () => {
    const filePath = join(tempDir, 'app.ts');
    await writeFile(filePath, 'const x = 1');
    const oldHash = await hashFile(filePath);

    // Now modify
    await writeFile(filePath, 'const x = 2');

    const files: FileEntry[] = [{ path: filePath, relativePath: 'app.ts', size: 11 }];
    const cache: CacheData = {
      version: '1.0.0',
      lastRun: '',
      files: { 'app.ts': oldHash },
    };

    const diff = await diffFiles(files, cache);
    expect(diff.changed.length).toBe(1);
    expect(diff.added.length).toBe(0);
  });

  it('should detect removed files', async () => {
    const filePath = join(tempDir, 'exists.ts');
    await writeFile(filePath, 'const x = 1');

    const files: FileEntry[] = [{ path: filePath, relativePath: 'exists.ts', size: 11 }];
    const cache: CacheData = {
      version: '1.0.0',
      lastRun: '',
      files: { 'exists.ts': 'somehash', 'deleted.ts': 'oldhash' },
    };

    const diff = await diffFiles(files, cache);
    expect(diff.removed).toContain('deleted.ts');
  });

  it('should detect unchanged files', async () => {
    const filePath = join(tempDir, 'stable.ts');
    await writeFile(filePath, 'const x = 1');
    const hash = await hashFile(filePath);

    const files: FileEntry[] = [{ path: filePath, relativePath: 'stable.ts', size: 11 }];
    const cache: CacheData = {
      version: '1.0.0',
      lastRun: '',
      files: { 'stable.ts': hash },
    };

    const diff = await diffFiles(files, cache);
    expect(diff.unchanged.length).toBe(1);
    expect(diff.changed.length).toBe(0);
    expect(diff.added.length).toBe(0);
  });
});

describe('buildHashMap', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-hash-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should build hash map from files', async () => {
    const filePath = join(tempDir, 'file.ts');
    await writeFile(filePath, 'hello');

    const files: FileEntry[] = [{ path: filePath, relativePath: 'file.ts', size: 5 }];
    const hashMap = await buildHashMap(files);

    expect(hashMap['file.ts']).toBeDefined();
    expect(hashMap['file.ts']!.length).toBe(64); // SHA-256 hex length
  });
});
