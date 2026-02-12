import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { readCache, writeCache, type CacheData } from '../src/core/cache.js';

describe('cache', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'codearchdoc-cache-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('should return empty cache when no file exists', async () => {
    const cache = await readCache(tempDir);
    expect(cache.version).toBe('1.0.0');
    expect(cache.lastRun).toBe('');
    expect(Object.keys(cache.files).length).toBe(0);
  });

  it('should write and read cache', async () => {
    const cacheData: CacheData = {
      version: '1.0.0',
      lastRun: '2026-01-01T00:00:00Z',
      files: {
        'src/app.ts': 'abc123',
        'src/util.ts': 'def456',
      },
    };

    await writeCache(tempDir, cacheData);
    const loaded = await readCache(tempDir);

    expect(loaded.version).toBe('1.0.0');
    expect(loaded.lastRun).toBe('2026-01-01T00:00:00Z');
    expect(loaded.files['src/app.ts']).toBe('abc123');
    expect(loaded.files['src/util.ts']).toBe('def456');
  });

  it('should overwrite existing cache', async () => {
    const first: CacheData = {
      version: '1.0.0',
      lastRun: '2026-01-01',
      files: { 'old.ts': 'hash1' },
    };
    await writeCache(tempDir, first);

    const second: CacheData = {
      version: '1.0.0',
      lastRun: '2026-02-01',
      files: { 'new.ts': 'hash2' },
    };
    await writeCache(tempDir, second);

    const loaded = await readCache(tempDir);
    expect(loaded.lastRun).toBe('2026-02-01');
    expect(loaded.files['old.ts']).toBeUndefined();
    expect(loaded.files['new.ts']).toBe('hash2');
  });
});
