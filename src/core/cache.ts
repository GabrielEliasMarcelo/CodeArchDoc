import { existsSync } from 'node:fs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';

export interface CacheData {
  version: string;
  lastRun: string;
  files: Record<string, string>;
}

function getCachePath(outputDir: string): string {
  return join(outputDir, '.codearchdoc-cache.json');
}

export async function readCache(outputDir: string): Promise<CacheData> {
  const cachePath = getCachePath(outputDir);

  if (!existsSync(cachePath)) {
    return { version: '1.0.0', lastRun: '', files: {} };
  }

  const raw = await readFile(cachePath, 'utf-8');
  return JSON.parse(raw) as CacheData;
}

export async function writeCache(
  outputDir: string,
  cache: CacheData,
): Promise<void> {
  const cachePath = getCachePath(outputDir);
  await mkdir(dirname(cachePath), { recursive: true });
  await writeFile(cachePath, JSON.stringify(cache, null, 2), 'utf-8');
}
