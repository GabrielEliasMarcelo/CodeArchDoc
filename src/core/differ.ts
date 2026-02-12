import type { FileEntry } from '../utils/file.utils.js';
import { hashFile } from '../utils/file.utils.js';
import type { CacheData } from './cache.js';

export interface DiffResult {
  changed: FileEntry[];
  added: FileEntry[];
  removed: string[];
  unchanged: FileEntry[];
}

export async function diffFiles(
  files: FileEntry[],
  cache: CacheData,
): Promise<DiffResult> {
  const changed: FileEntry[] = [];
  const added: FileEntry[] = [];
  const unchanged: FileEntry[] = [];
  const currentPaths = new Set<string>();

  for (const file of files) {
    currentPaths.add(file.relativePath);
    const currentHash = await hashFile(file.path);
    const cachedHash = cache.files[file.relativePath];

    if (!cachedHash) {
      added.push(file);
    } else if (cachedHash !== currentHash) {
      changed.push(file);
    } else {
      unchanged.push(file);
    }
  }

  const removed = Object.keys(cache.files).filter(
    (path) => !currentPaths.has(path),
  );

  return { changed, added, removed, unchanged };
}

export async function buildHashMap(
  files: FileEntry[],
): Promise<Record<string, string>> {
  const hashMap: Record<string, string> = {};

  for (const file of files) {
    hashMap[file.relativePath] = await hashFile(file.path);
  }

  return hashMap;
}
