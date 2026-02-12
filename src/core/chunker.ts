import { readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { FileEntry } from '../utils/file.utils.js';
import { estimateTokens } from '../utils/token.utils.js';

export interface Chunk {
  id: string;
  files: FileEntry[];
  content: string;
  tokenEstimate: number;
}

const DEFAULT_MAX_CHUNK_TOKENS = 30_000;

export async function chunkFiles(
  files: FileEntry[],
  maxTokens: number = DEFAULT_MAX_CHUNK_TOKENS,
): Promise<Chunk[]> {
  const moduleGroups = groupByModule(files);
  const chunks: Chunk[] = [];
  let chunkIndex = 0;

  for (const [moduleName, moduleFiles] of Object.entries(moduleGroups)) {
    let currentFiles: FileEntry[] = [];
    let currentContent = '';
    let currentTokens = 0;

    for (const file of moduleFiles) {
      const fileContent = await readFile(file.path, 'utf-8');
      const header = `\n--- File: ${file.relativePath} ---\n`;
      const fullContent = header + fileContent;
      const tokens = estimateTokens(fullContent);

      if (currentTokens + tokens > maxTokens && currentFiles.length > 0) {
        chunks.push({
          id: `chunk-${chunkIndex++}`,
          files: currentFiles,
          content: currentContent,
          tokenEstimate: currentTokens,
        });
        currentFiles = [];
        currentContent = '';
        currentTokens = 0;
      }

      currentFiles.push(file);
      currentContent += fullContent;
      currentTokens += tokens;
    }

    if (currentFiles.length > 0) {
      chunks.push({
        id: `${moduleName}-${chunkIndex++}`,
        files: currentFiles,
        content: currentContent,
        tokenEstimate: currentTokens,
      });
    }
  }

  return chunks;
}

function groupByModule(files: FileEntry[]): Record<string, FileEntry[]> {
  const groups: Record<string, FileEntry[]> = {};

  for (const file of files) {
    const dir = dirname(file.relativePath.replace(/\\/g, '/'));
    const module = dir === '.' ? 'root' : dir.split('/')[0]!;

    if (!groups[module]) {
      groups[module] = [];
    }
    groups[module]!.push(file);
  }

  return groups;
}
