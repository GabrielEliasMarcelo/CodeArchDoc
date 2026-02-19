import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Config } from '../config/config.loader.js';
import { buildFileTree, type FileEntry } from '../utils/file.utils.js';

export interface ScanResult {
  files: FileEntry[];
  projectRoot: string;
}

async function loadIgnoreFile(projectRoot: string): Promise<string[]> {
  const ignorePath = join(projectRoot, '.codearchdocignore');
  if (!existsSync(ignorePath)) return [];

  const content = await readFile(ignorePath, 'utf-8');
  return content
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
}

export async function scanCodebase(
  projectRoot: string,
  config: Config,
): Promise<ScanResult> {
  const ignoreFilePatterns = await loadIgnoreFile(projectRoot);
  // Always exclude the outputDir so the scanner never walks into generated output
  const ignorePatterns = [...config.ignore, ...ignoreFilePatterns, config.outputDir];

  const files = await buildFileTree(projectRoot, ignorePatterns, config.maxFileSize);

  return { files, projectRoot };
}
