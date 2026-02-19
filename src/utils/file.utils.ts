import { createHash } from 'node:crypto';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';

export async function hashFile(filePath: string): Promise<string> {
  const content = await readFile(filePath);
  return createHash('sha256').update(content).digest('hex');
}

export async function readTextFile(filePath: string): Promise<string> {
  return readFile(filePath, 'utf-8');
}

export interface FileEntry {
  path: string;
  relativePath: string;
  size: number;
}

export async function buildFileTree(
  rootDir: string,
  ignorePatterns: string[],
  maxFileSize: number,
): Promise<FileEntry[]> {
  const entries: FileEntry[] = [];

  async function walk(dir: string): Promise<void> {
    let items;
    try {
      items = await readdir(dir, { withFileTypes: true });
    } catch {
      // Directory may have been removed or be a broken symlink — skip it
      return;
    }

    for (const item of items) {
      const fullPath = join(dir, item.name);
      const relPath = relative(rootDir, fullPath);

      if (shouldIgnore(relPath, item.name, ignorePatterns)) {
        continue;
      }

      if (item.isDirectory()) {
        await walk(fullPath);
      } else if (item.isFile()) {
        const fileStat = await stat(fullPath);
        if (fileStat.size <= maxFileSize) {
          entries.push({
            path: fullPath,
            relativePath: relPath,
            size: fileStat.size,
          });
        }
      }
    }
  }

  await walk(rootDir);
  return entries.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

function shouldIgnore(relativePath: string, name: string, patterns: string[]): boolean {
  const sensitiveFiles = ['.env', 'credentials', 'secrets', '.codearchdoc-cache.json', '.codearchdocignore'];

  if (sensitiveFiles.some((s) => name.includes(s))) {
    return true;
  }

  for (const pattern of patterns) {
    const normalizedPattern = pattern.replace(/\\/g, '/');
    const normalizedPath = relativePath.replace(/\\/g, '/');

    if (normalizedPath === normalizedPattern) return true;
    if (normalizedPath.startsWith(normalizedPattern + '/')) return true;
    if (name === normalizedPattern) return true;

    if (normalizedPattern.startsWith('*.')) {
      const ext = normalizedPattern.slice(1);
      if (name.endsWith(ext)) return true;
    }
  }

  return false;
}

export function formatFileTree(files: FileEntry[]): string {
  const lines: string[] = [];
  const dirs = new Set<string>();

  for (const file of files) {
    const parts = file.relativePath.replace(/\\/g, '/').split('/');
    let current = '';
    for (let i = 0; i < parts.length - 1; i++) {
      current = current ? `${current}/${parts[i]}` : parts[i];
      if (!dirs.has(current)) {
        dirs.add(current);
        const indent = '  '.repeat(i);
        lines.push(`${indent}${parts[i]}/`);
      }
    }
    const indent = '  '.repeat(parts.length - 1);
    lines.push(`${indent}${parts[parts.length - 1]}`);
  }

  return lines.join('\n');
}
